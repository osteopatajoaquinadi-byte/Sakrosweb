// Comunidad Sakros: membresía mensual con entrada propia en sakros.cl/comunidad.
// - Método REST completo mientras la membresía está activa; después de 3 meses
//   pagados queda para siempre.
// - Precio de miembro en Osteopatía (hasta 2 al mes), Kinesiología (hasta 10 al mes),
//   Posturología clínica (hasta 2 al mes) y Estudio biomecánico/plantillas.
// - Sakros Go Entrenamiento a precio de miembro.
// - Charlas mensuales (config/charlas, se editan en el panel del equipo).
// - Consultas por WhatsApp con tope mensual (CONSULTAS_MES).
// Al reservar en sakros.cl el precio de miembro exige la sesión abierta en ese
// navegador (no basta escribir el correo de un miembro) y que el correo de la
// reserva sea el de la cuenta.
import { NextRequest } from "next/server";
import { Resend } from "resend";
import { getServiceClient } from "@/lib/supabase";
import { emailFrom } from "@/lib/email";
import { renderBrandedEmail } from "@/lib/email-template";
import { errorServidor } from "@/lib/go-errores";
import { avisarDueno, pesos } from "@/lib/aviso-dueno";
import { cambiarMontoSuscripcion, leerVenta, type Preapproval } from "@/lib/go-suscripcion";

type Db = ReturnType<typeof getServiceClient>;
const literal = (s: string) => s.trim().toLowerCase().replace(/[\\%_]/g, "\\$&");

export const PRECIO_COMUNIDAD = 14990;
export const PRECIO_GO_MIEMBRO = 12500;
// Precio normal de Sakros Go Entrenamiento (sin promociones como Black Friday), para mostrar el ahorro.
export const PRECIO_GO_NORMAL = 25000;
export const MESES_REST = 3;
export const TERMINOS_COMUNIDAD_V = "2026-12";
export const PRECIO_MIEMBRO: Record<string, number> = {
  osteopatia: 35000,
  kinesiologia: 20000,
  posturologia: 25000,
  "estudio-biomecanico": 35000,
};
// Sesiones al mes con precio de miembro, por servicio (sin tope: estudio biomecánico).
export const TOPE_MES: Record<string, number> = { osteopatia: 2, kinesiologia: 10, posturologia: 2 };

export type Usuario = { userId: string; email: string };
export type Miembro = {
  user_id: string;
  email: string;
  mp_preapproval_id: string | null;
  mp_estado: string | null;
  hasta: string | null;
  cobros_base: number;
  cobros: number;
  rest_estado: "ninguno" | "temporal" | "permanente" | "previo";
  vencimiento_procesado: boolean;
  terminos_v: string | null;
};

// Usuario de la sesión de Supabase (la misma de Sakros Go y de /comunidad).
export async function usuarioDeToken(request: NextRequest): Promise<Usuario | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await getServiceClient().auth.getUser(token);
  if (error || !data.user?.email) return null;
  return { userId: data.user.id, email: data.user.email.toLowerCase() };
}

export async function leerMiembro(db: Db, userId: string): Promise<Miembro | null> {
  const { data } = await db.from("comunidad_miembros").select("*").eq("user_id", userId).maybeSingle();
  return (data as Miembro | null) ?? null;
}

export const activo = (m: Miembro | null) => !!m?.hasta && new Date(m.hasta) > new Date();

export async function esMiembroActivo(db: Db, userId: string): Promise<boolean> {
  return activo(await leerMiembro(db, userId));
}

// Precio que corresponde a esta reserva: el de miembro si la persona es miembro activo
// y no superó el tope del mes de la reserva; si no, el normal.
export async function precioReserva(
  db: Db,
  p: { email: string; slug: string; precioNormal: number; fecha: string; usuario: Usuario | null },
): Promise<{ precio: number; comunidad: boolean }> {
  const normal = { precio: p.precioNormal, comunidad: false };
  const miembro = PRECIO_MIEMBRO[p.slug];
  if (!miembro || miembro >= p.precioNormal) return normal;
  const u = p.usuario;
  if (!u || u.email !== p.email.trim().toLowerCase()) return normal;
  if (!(await esMiembroActivo(db, u.userId))) return normal;
  const tope = TOPE_MES[p.slug];
  if (tope) {
    const mes = p.fecha.slice(0, 7);
    const fin = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 1)).toISOString().slice(0, 10);
    const { data: sv, error: errSv } = await db.from("services").select("id").eq("slug", p.slug);
    if (errSv || !sv?.length) return normal;
    const { count, error } = await db
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .ilike("client_email", literal(p.email))
      .eq("comunidad", true)
      .in("service_id", sv.map((x) => x.id))
      .neq("status", "cancelled")
      .gte("booking_date", `${mes}-01`)
      .lt("booking_date", fin);
    // Sin un conteo válido no se puede comprobar el tope: precio normal.
    if (error || count === null || count >= tope) return normal;
  }
  return { precio: miembro, comunidad: true };
}

export const esReferenciaComunidad = (ref: string | null | undefined) => !!ref && ref.startsWith("comunidad:");

// Actualiza la membresía con lo que dice Mercado Pago. Idempotente. Da el Método REST
// con el primer cobro y lo deja permanente al tercero.
export async function sincronizarComunidad(db: Db, pre: Preapproval) {
  const userId = (pre.external_reference ?? "").slice("comunidad:".length);
  if (!userId) return null;
  const actual = await leerMiembro(db, userId);
  if (!actual) return null; // se crea al iniciar el pago (POST /api/comunidad/suscripcion)

  let hasta = actual.hasta ? new Date(actual.hasta) : null;
  const ultimo = pre.summarized?.last_charged_date ? new Date(pre.summarized.last_charged_date) : null;
  if (ultimo && !isNaN(+ultimo)) {
    const nuevo = new Date(ultimo);
    nuevo.setMonth(nuevo.getMonth() + 1);
    nuevo.setDate(nuevo.getDate() + 1); // un día de margen para el cobro siguiente
    if (!hasta || nuevo > hasta) hasta = nuevo;
  } else if (pre.status === "authorized") {
    const prov = new Date(Date.now() + 3 * 86400000); // primer cobro aún en proceso
    if (!hasta || prov > hasta) hasta = prov;
  }

  // Cobros de esta suscripción (si es otra, los anteriores quedan en cobros_base).
  const otra = actual.mp_preapproval_id !== pre.id;
  const base = otra ? actual.cobros : actual.cobros_base;
  const cobrosAqui = Math.max(pre.summarized?.charged_quantity ?? 0, ultimo ? 1 : 0, otra ? 0 : actual.cobros - actual.cobros_base);
  const cobros = base + cobrosAqui;
  const vigente = !!hasta && hasta > new Date();

  let rest = actual.rest_estado;
  let resultadoRest: string | null = null;
  if (vigente && cobros >= 1 && rest === "ninguno") {
    const { data, error } = await db.rpc("comunidad_rest_dar", { p_email: actual.email });
    if (error) throw new Error(`Método REST: ${error.message}`);
    resultadoRest = String(data);
    rest = resultadoRest === "previo" ? "previo" : "temporal";
  }
  if (rest === "temporal" && cobros >= MESES_REST) rest = "permanente";

  await db
    .from("comunidad_miembros")
    .update({
      mp_preapproval_id: pre.id,
      mp_estado: pre.status,
      hasta: hasta ? hasta.toISOString() : null,
      cobros_base: base,
      cobros,
      rest_estado: rest,
      vencimiento_procesado: vigente ? false : actual.vencimiento_procesado,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  // Aviso a Joaquín: membresía nueva o cancelada (solo al cambiar de estado).
  const antes = otra ? null : actual.mp_estado;
  const nueva = pre.status === "authorized" && antes !== "authorized";
  const cancelada = pre.status === "cancelled" && antes === "authorized";
  if (nueva || cancelada) {
    const monto = pre.auto_recurring?.transaction_amount ? Math.round(pre.auto_recurring.transaction_amount) : null;
    await avisarDueno(db, {
      clave: `comunidad:${pre.id}:${pre.status}`,
      marca: "sakros",
      asunto: nueva ? `Comunidad Sakros: nuevo miembro · ${actual.email}` : `Comunidad Sakros: canceló · ${actual.email}`,
      titulo: nueva ? "Nuevo miembro de la Comunidad" : "Cancelación en la Comunidad",
      parrafos: nueva
        ? [`${actual.email} se suscribió a la Comunidad Sakros por ${pesos(monto)} al mes.`, cobros > 1 ? `Vuelve: ya llevaba ${cobros - 1} mes(es) pagados antes.` : ""]
        : [`${actual.email} canceló su membresía de la Comunidad Sakros después de ${cobros} cobro(s).`, hasta ? `Mantiene el acceso hasta el ${hasta.toLocaleDateString("es-CL", { timeZone: "America/Santiago" })}.` : ""],
    }).catch((e) => errorServidor("Aviso de membresía Comunidad", e));
  }

  if (resultadoRest === "nuevo" || resultadoRest === "ebook") {
    await correoRest(actual.email, resultadoRest === "nuevo").catch((e) => errorServidor("Correo Método REST (Comunidad)", e));
  }
  return { userId, hasta, cobros, rest };
}

async function correoRest(email: string, nuevo: boolean) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const { html, text } = renderBrandedEmail({
    preheader: "Tu acceso al Método REST, incluido en la Comunidad Sakros",
    title: "Ya tienes el Método REST",
    greeting: "Hola:",
    paragraphs: nuevo
      ? [
          "Como miembro de la Comunidad Sakros tienes el Método REST completo para mejorar tu sueño: el ebook, el plan de 21 días, las respiraciones guiadas y el seguimiento.",
          `Para entrar, crea tu contraseña en metodorest.cl/recuperar con este mismo correo (${email}). Después entras en metodorest.cl/login.`,
          `Después de ${MESES_REST} meses en la Comunidad, el Método REST queda tuyo para siempre.`,
        ]
      : [
          "Como miembro de la Comunidad Sakros ya tienes el Método REST completo, no solo el ebook: el plan de 21 días, las respiraciones guiadas y el seguimiento.",
          "Entra en metodorest.cl con el mismo correo y contraseña de siempre.",
          `Después de ${MESES_REST} meses en la Comunidad, el Método REST completo queda tuyo para siempre.`,
        ],
    cta: nuevo
      ? { label: "Crear mi contraseña", href: "https://metodorest.cl/recuperar" }
      : { label: "Entrar al Método REST", href: "https://metodorest.cl/login" },
    closing: ["Joaquín Adi", "Sakros"],
  });
  const r = await new Resend(key).emails.send({
    from: emailFrom("Comunidad Sakros"),
    to: email,
    subject: "Tu acceso al Método REST (Comunidad Sakros)",
    html,
    text,
  });
  if (r.error) throw new Error(r.error.message);
}

// Membresías que terminaron (se corre a diario): quita el Método REST si aún no
// cumplía los 3 meses y devuelve Sakros Go al precio normal.
export async function vencerComunidad(db: Db) {
  const { data } = await db
    .from("comunidad_miembros")
    .select("*")
    .eq("vencimiento_procesado", false)
    .lt("hasta", new Date().toISOString());
  const venta = await leerVenta(db);
  let n = 0;
  for (const m of (data ?? []) as Miembro[]) {
    try {
      if (m.rest_estado === "temporal") {
        const { error } = await db.rpc("comunidad_rest_quitar", { p_email: m.email });
        if (error) throw new Error(error.message);
      }
      // Sakros Go a precio de miembro: los cobros siguientes vuelven al precio normal.
      const { data: gm } = await db.from("go_miembros").select("atleta").eq("user_id", m.user_id).maybeSingle();
      if (gm?.atleta && venta.precio >= 1000) {
        const { data: ga } = await db
          .from("go_accesos")
          .select("mp_preapproval_id, mp_estado, precio")
          .eq("atleta", gm.atleta)
          .maybeSingle();
        if (ga?.mp_preapproval_id && ga.mp_estado === "authorized" && ga.precio === PRECIO_GO_MIEMBRO) {
          await cambiarMontoSuscripcion(ga.mp_preapproval_id, venta.precio);
          await db.from("go_accesos").update({ precio: venta.precio }).eq("atleta", gm.atleta);
        }
      }
      await db
        .from("comunidad_miembros")
        .update({
          rest_estado: m.rest_estado === "temporal" ? "ninguno" : m.rest_estado,
          vencimiento_procesado: true,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", m.user_id);
      n++;
    } catch (e) {
      await errorServidor("Vencer membresía Comunidad", e);
    }
  }
  return n;
}

// Consultas por WhatsApp incluidas en la membresía, por mes calendario (hora de Chile).
export const CONSULTAS_MES = 3;

// Medianoche del día 1 en Chile, con el horario que corresponda ese día (UTC-3 en verano, UTC-4 en invierno).
export function inicioMesChile(ahora: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });
  const mes = fmt.format(ahora).slice(0, 7);
  for (const off of ["-03:00", "-04:00"]) {
    const d = new Date(`${mes}-01T00:00:00${off}`);
    if (fmt.format(d).replace(/\D/g, "").endsWith(`${mes.replace("-", "")}0100`)) return d.toISOString();
  }
  return new Date(`${mes}-01T00:00:00-04:00`).toISOString();
}

export async function consultasDelMes(db: Db, userId: string): Promise<number | null> {
  const { count, error } = await db
    .from("comunidad_consultas")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", inicioMesChile());
  return error || count === null ? null : count;
}

export async function consultasPorMiembroDelMes(db: Db): Promise<Record<string, number>> {
  const { data } = await db.from("comunidad_consultas").select("user_id").gte("created_at", inicioMesChile());
  const r: Record<string, number> = {};
  for (const x of data ?? []) r[x.user_id as string] = (r[x.user_id as string] ?? 0) + 1;
  return r;
}
