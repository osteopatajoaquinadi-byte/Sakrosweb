import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { esMiembroActivo, usuarioDeToken } from "@/lib/comunidad";
import { avisarDueno } from "@/lib/aviso-dueno";
import { errorServidor } from "@/lib/go-errores";

// POST: un miembro deja su opinión desde su espacio. Se guarda y le llega un correo a Joaquín.
export async function POST(request: NextRequest) {
  const u = await usuarioDeToken(request);
  if (!u) return NextResponse.json({ error: "Inicia sesión de nuevo." }, { status: 401 });
  let b: { texto?: unknown; nota?: unknown };
  try {
    b = JSON.parse((await request.text()).slice(0, 6000));
  } catch {
    return NextResponse.json({ error: "No se pudo leer tu opinión." }, { status: 400 });
  }
  const texto = typeof b.texto === "string" ? b.texto.trim().slice(0, 2000) : "";
  if (!texto) return NextResponse.json({ error: "Escribe tu opinión antes de enviarla." }, { status: 400 });
  const n = Number(b.nota);
  const nota = Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;

  const db = getServiceClient();
  if (!(await esMiembroActivo(db, u.userId))) {
    return NextResponse.json({ error: "Las opiniones son para miembros activos." }, { status: 403 });
  }
  // Tope de 5 por persona al día para que un error no llene la tabla ni el correo.
  const hx = createHash("md5").update("comunidad-opinion:" + u.userId).digest("hex");
  const clave = `${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20, 32)}`;
  const { data: permitido } = await db.rpc("go_usar", { p_user: clave, p_max: 5 });
  if (permitido === false) return NextResponse.json({ error: "Ya nos dejaste varias opiniones hoy. Gracias: las leemos todas." }, { status: 429 });

  const { data, error } = await db.from("comunidad_opiniones").insert({ user_id: u.userId, email: u.email, nota, texto }).select("id").single();
  if (error) {
    await errorServidor("Comunidad: guardar opinión", error, { userId: u.userId });
    return NextResponse.json({ error: "No se pudo guardar tu opinión. Inténtalo de nuevo." }, { status: 500 });
  }
  await avisarDueno(db, {
    clave: `opinion:${data.id}`,
    marca: "sakros",
    asunto: `Comunidad Sakros: opinión de ${u.email}${nota ? ` · ${nota}/5` : ""}`,
    titulo: "Nueva opinión de un miembro",
    parrafos: [`${u.email} dejó esta opinión desde su espacio de la Comunidad${nota ? ` (nota ${nota} de 5)` : ""}:`, `«${texto}»`],
  }).catch((e) => errorServidor("Comunidad: aviso de opinión", e));
  return NextResponse.json({ ok: true });
}
