import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { errorServidor } from "@/lib/go-errores";
import { leerSuscripcion, leerVenta } from "@/lib/go-suscripcion";
import { siteConfig } from "@/lib/site-config";
import {
  CONSULTAS_MES,
  consultasDelMes,
  MESES_REST,
  PRECIO_COMUNIDAD,
  PRECIO_GO_MIEMBRO,
  TERMINOS_COMUNIDAD_V,
  activo,
  leerMiembro,
  sincronizarComunidad,
  usuarioDeToken,
} from "@/lib/comunidad";

// Estado de la membresía de quien tiene la sesión abierta en /comunidad.
// Si está por vencer (o recién pagó), consulta a Mercado Pago por si el aviso no llegó.
export async function GET(request: NextRequest) {
  const u = await usuarioDeToken(request);
  if (!u) return NextResponse.json({ error: "Inicia sesión de nuevo." }, { status: 401 });
  const db = getServiceClient();
  let m = await leerMiembro(db, u.userId);
  const pronto = !m?.hasta || new Date(m.hasta).getTime() < Date.now() + 2 * 86400000;
  if (m?.mp_preapproval_id && pronto && m.mp_estado !== "cancelled" && process.env.MP_ACCESS_TOKEN) {
    try {
      await sincronizarComunidad(db, await leerSuscripcion(m.mp_preapproval_id));
      m = await leerMiembro(db, u.userId);
    } catch (e) {
      await errorServidor("Comunidad: sincronizar", e, { userId: u.userId });
    }
  }
  const esActivo = activo(m);
  let charlas: unknown[] = [];
  if (esActivo) {
    const { data } = await db.from("go_docs").select("data").eq("path", "config").eq("id", "charlas").maybeSingle();
    const l = (data?.data as { lista?: unknown } | undefined)?.lista;
    charlas = Array.isArray(l) ? l : [];
  }
  // Precio normal de Sakros Go (el de la venta), para mostrar el ahorro del miembro.
  const precioGoNormal = esActivo ? (await leerVenta(db).catch(() => null))?.precio || null : null;
  return NextResponse.json({
    email: u.email,
    precioGoNormal,
    // Sin el enlace directo de reseñas, la búsqueda de Google muestra la ficha con «Escribir una reseña».
    resenaUrl: siteConfig.googleReviewUrl || "https://www.google.com/search?q=Sakros+Vi%C3%B1a+del+Mar+rese%C3%B1as",
    activo: esActivo,
    hasta: m?.hasta ?? null,
    estado: m?.mp_estado ?? null,
    cobros: m?.cobros ?? 0,
    rest: m?.rest_estado ?? "ninguno",
    mesesRest: MESES_REST,
    precio: PRECIO_COMUNIDAD,
    precioGo: PRECIO_GO_MIEMBRO,
    terminosV: TERMINOS_COMUNIDAD_V,
    charlas,
    consultasMes: CONSULTAS_MES,
    consultasUsadas: esActivo ? ((await consultasDelMes(db, u.userId)) ?? 0) : 0,
  });
}
