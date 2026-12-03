import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getServiceClient } from "@/lib/supabase";
import { readSession } from "@/lib/equipo-auth";
import { emailFrom } from "@/lib/email";
import { renderBrandedEmail } from "@/lib/email-template";
import { CONSULTAS_MES, PRECIO_COMUNIDAD, consultasPorMiembroDelMes, type Miembro } from "@/lib/comunidad";

// Comunidad Sakros en el panel del equipo (solo administradores): miembros, reservas
// con precio de miembro, charlas y aviso por correo de una charla nueva.

function soloAdmin(request: NextRequest) {
  const user = readSession(request);
  if (!user) return { denied: NextResponse.json({ error: "Sesión expirada. Vuelve a ingresar." }, { status: 401 }) };
  if (user.role !== "admin") return { denied: NextResponse.json({ error: "Solo administradores." }, { status: 403 }) };
  return { user };
}

type Charla = { fecha: string; titulo: string; url: string };

function limpiarCharlas(l: unknown): Charla[] | null {
  if (!Array.isArray(l) || l.length > 60) return null;
  const out: Charla[] = [];
  for (const c of l as Record<string, unknown>[]) {
    const titulo = String(c?.titulo ?? "").trim().slice(0, 150);
    if (!titulo) continue;
    const fecha = String(c?.fecha ?? "").trim();
    const url = String(c?.url ?? "").trim();
    out.push({
      titulo,
      fecha: /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : "",
      url: /^https:\/\/\S+$/.test(url) ? url.slice(0, 500) : "",
    });
  }
  return out;
}

export async function GET(request: NextRequest) {
  const { denied } = soloAdmin(request);
  if (denied) return denied;
  const db = getServiceClient();
  const ahora = new Date();
  const mesIni = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), 1)).toISOString().slice(0, 10);

  const [{ data: m, error }, { data: ch }, { data: rs }] = await Promise.all([
    db.from("comunidad_miembros").select("*").order("created_at", { ascending: false }),
    db.from("go_docs").select("data").eq("path", "config").eq("id", "charlas").maybeSingle(),
    db
      .from("bookings")
      .select("id, client_name, client_email, booking_date, start_time, precio_clp, status, services(name)")
      .eq("comunidad", true)
      .gte("booking_date", mesIni)
      .order("booking_date", { ascending: true })
      .limit(200),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const consultas = await consultasPorMiembroDelMes(db);
  const miembros = ((m ?? []) as Miembro[]).map((x) => ({
    email: x.email,
    estado: x.mp_estado,
    hasta: x.hasta,
    activo: !!x.hasta && new Date(x.hasta) > ahora,
    cobros: x.cobros,
    rest: x.rest_estado,
    consultas: consultas[x.user_id] ?? 0,
    desde: (x as unknown as { created_at: string }).created_at,
  }));
  const activos = miembros.filter((x) => x.activo);
  const lista = (ch?.data as { lista?: unknown } | undefined)?.lista;
  return NextResponse.json({
    miembros,
    resumen: {
      activos: activos.length,
      renuevan: activos.filter((x) => x.estado === "authorized").length,
      ingresoMensual: activos.filter((x) => x.estado === "authorized").length * PRECIO_COMUNIDAD,
      restPermanente: miembros.filter((x) => x.rest === "permanente").length,
      reservasMes: (rs ?? []).filter((r) => r.status !== "cancelled").length,
    },
    reservas: (rs ?? []).map((r) => ({
      ...r,
      servicio: (r.services as unknown as { name?: string } | null)?.name ?? "",
    })),
    charlas: Array.isArray(lista) ? lista : [],
    consultasMes: CONSULTAS_MES,
  });
}

// PUT: guarda la lista de charlas (la ven los miembros en sakros.cl/comunidad).
export async function PUT(request: NextRequest) {
  const { denied } = soloAdmin(request);
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const lista = limpiarCharlas(body.charlas);
  if (!lista) return NextResponse.json({ error: "Lista de charlas no válida." }, { status: 400 });
  const { error } = await getServiceClient()
    .from("go_docs")
    .upsert({ path: "config", id: "charlas", data: { lista, t: Date.now() } });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, charlas: lista });
}

// POST: avisa por correo a los miembros activos que hay una charla nueva.
export async function POST(request: NextRequest) {
  const { denied } = soloAdmin(request);
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const titulo = String(body.titulo ?? "").trim().slice(0, 150);
  if (!titulo) return NextResponse.json({ error: "Falta el título de la charla." }, { status: 400 });
  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ error: "El envío de correos no está configurado." }, { status: 503 });

  const db = getServiceClient();
  const { data } = await db.from("comunidad_miembros").select("email, hasta").gt("hasta", new Date().toISOString());
  const correos = [...new Set((data ?? []).map((x) => x.email as string))];
  if (!correos.length) return NextResponse.json({ error: "No hay miembros activos." }, { status: 409 });

  const { html, text } = renderBrandedEmail({
    preheader: `Nueva charla de la Comunidad Sakros: ${titulo}`,
    badge: { text: "Comunidad Sakros", tone: "info" },
    title: `Nueva charla: ${titulo}`,
    greeting: "Hola:",
    paragraphs: [
      "Ya está disponible la charla de este mes de la Comunidad Sakros.",
      "Entra a tu cuenta para verla cuando quieras.",
    ],
    cta: { label: "Ver la charla", href: "https://www.sakros.cl/comunidad#cuenta" },
    closing: ["Un abrazo,", "Joaquín Adi", "Sakros"],
  });
  const resend = new Resend(key);
  let enviados = 0;
  // Lotes de hasta 100 correos (cada miembro recibe el suyo; nadie ve los demás).
  for (let i = 0; i < correos.length; i += 100) {
    const lote = correos.slice(i, i + 100).map((to) => ({
      from: emailFrom("Comunidad Sakros"),
      to,
      subject: `Nueva charla de la Comunidad Sakros: ${titulo}`,
      html,
      text,
    }));
    const r = await resend.batch.send(lote);
    if (r.error) return NextResponse.json({ error: r.error.message, enviados }, { status: 502 });
    enviados += lote.length;
  }
  return NextResponse.json({ ok: true, enviados });
}
