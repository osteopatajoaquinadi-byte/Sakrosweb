import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { goMiembro } from "@/lib/go-auth";
import { TERMINOS_V, esCodigoFamilia, leerVenta, prepComunidadHasta, promoDe, sincronizarSuscripcion } from "@/lib/go-suscripcion";
import { errorServidor } from "@/lib/go-errores";
import { PRECIO_GO_MIEMBRO, esMiembroActivo } from "@/lib/comunidad";

// Estado del acceso del cliente (suscripción o acceso dado por el coach).
// Si la suscripción está por vencer, consulta a Mercado Pago por si ya hubo
// un cobro nuevo (por si el aviso automático no llegó).
export async function GET(request: NextRequest) {
  const m = await goMiembro(request);
  if (!m) return NextResponse.json({ error: "Inicia sesión de nuevo." }, { status: 401 });
  const db = getServiceClient();
  const venta = await leerVenta(db);
  if (m.rol === "coach") return NextResponse.json({ rol: "coach", activo: true, venta, terminosV: TERMINOS_V });

  let { data: a } = await db.from("go_accesos").select("*").eq("atleta", m.atleta).maybeSingle();
  const pronto = !a?.hasta || new Date(a.hasta).getTime() < Date.now() + 2 * 86400000;
  if (a?.mp_preapproval_id && pronto && a.mp_estado !== "cancelled" && process.env.MP_ACCESS_TOKEN) {
    try {
      await sincronizarSuscripcion(db, a.mp_preapproval_id);
      ({ data: a } = await db.from("go_accesos").select("*").eq("atleta", m.atleta).maybeSingle());
    } catch (e) {
      console.error("Sakros Go, sincronizar suscripción:", e);
      await errorServidor("Sincronizar suscripción", e, m);
    }
  }
  const pagado = !!a?.hasta && new Date(a.hasta) > new Date();
  // Miembros de la Comunidad Sakros: Prep incluido y Entrenamiento mensual a precio de miembro.
  const miembro = await esMiembroActivo(db, m.userId);
  const prepCom = !pagado && miembro ? await prepComunidadHasta(db, m.userId) : null;
  const v = miembro && venta.precio >= 1000 ? { ...venta, precio: Math.min(venta.precio, PRECIO_GO_MIEMBRO) } : venta;
  return NextResponse.json({
    miembroComunidad: miembro,
    rol: "cliente",
    activo: pagado || !!prepCom,
    hasta: prepCom ?? a?.hasta ?? null,
    origen: prepCom ? "comunidad" : a?.origen ?? null,
    plan: prepCom ? "prep" : a?.plan ?? "entrenamiento",
    estado: prepCom ? null : a?.mp_estado ?? null,
    // El precio familia Sakros solo se muestra con el código (?codigo=).
    // Código de alianza (?codigo=VOLEYAM): descuento en los primeros meses.
    venta: {
      ...(esCodigoFamilia(request.nextUrl.searchParams.get("codigo")) ? v : { ...v, familia: null }),
      promo: promoDe(request.nextUrl.searchParams.get("codigo")),
    },
    terminosV: TERMINOS_V,
  });
}
