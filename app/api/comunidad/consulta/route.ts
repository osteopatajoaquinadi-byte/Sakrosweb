import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { siteConfig } from "@/lib/site-config";
import { CONSULTAS_MES, consultasDelMes, esMiembroActivo, usuarioDeToken } from "@/lib/comunidad";

// POST: registra una consulta por WhatsApp del mes (tope CONSULTAS_MES) y devuelve el
// enlace de WhatsApp con el mensaje listo, para que el equipo sepa que es de la Comunidad.
export async function POST(request: NextRequest) {
  const u = await usuarioDeToken(request);
  if (!u) return NextResponse.json({ error: "Inicia sesión de nuevo." }, { status: 401 });
  const db = getServiceClient();
  if (!(await esMiembroActivo(db, u.userId))) {
    return NextResponse.json({ error: "Las consultas son para miembros activos." }, { status: 403 });
  }
  const usadas = await consultasDelMes(db, u.userId);
  if (usadas === null) return NextResponse.json({ error: "No se pudo revisar tus consultas. Inténtalo de nuevo." }, { status: 500 });
  if (usadas >= CONSULTAS_MES) {
    return NextResponse.json(
      { error: `Ya usaste tus ${CONSULTAS_MES} consultas de este mes. Se renuevan el día 1.` },
      { status: 409 },
    );
  }
  const { error } = await db.from("comunidad_consultas").insert({ user_id: u.userId, email: u.email });
  if (error) return NextResponse.json({ error: "No se pudo registrar la consulta. Inténtalo de nuevo." }, { status: 500 });
  const n = usadas + 1;
  // Consulta guiada: motivo, qué pasa, desde cuándo, dolor y qué quiere resolver.
  let b: Record<string, unknown> = {};
  try {
    b = JSON.parse((await request.text()).slice(0, 6000) || "{}");
  } catch {}
  const campo = (k: string) => (typeof b[k] === "string" ? (b[k] as string).replace(/\s+/g, " ").trim().slice(0, 400) : "");
  const dolor = Number(b.dolor);
  const lineas = [
    `Hola, soy miembro de la Comunidad Sakros (${u.email}). Consulta ${n} de ${CONSULTAS_MES} de este mes.`,
    campo("motivo") && `Motivo: ${campo("motivo")}`,
    campo("detalle") && `Qué me pasa: ${campo("detalle")}`,
    campo("desde") && `Desde cuándo: ${campo("desde")}`,
    Number.isInteger(dolor) && dolor >= 0 && dolor <= 10 && b.dolor !== "" && b.dolor != null ? `Dolor (0 a 10): ${dolor}` : "",
    campo("objetivo") && `Qué quiero resolver: ${campo("objetivo")}`,
  ].filter(Boolean);
  const texto = lineas.length > 1 ? lineas.join("\n") : `${lineas[0]} `;
  return NextResponse.json({
    url: `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(texto)}`,
    usadas: n,
  });
}
