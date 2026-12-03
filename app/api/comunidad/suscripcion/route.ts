import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { errorServidor } from "@/lib/go-errores";
import { cancelarSuscripcion, crearSuscripcionComunidad, leerSuscripcion } from "@/lib/go-suscripcion";
import {
  PRECIO_COMUNIDAD,
  TERMINOS_COMUNIDAD_V,
  activo,
  leerMiembro,
  sincronizarComunidad,
  usuarioDeToken,
} from "@/lib/comunidad";

// POST: crea la suscripción mensual de la Comunidad en Mercado Pago y devuelve el enlace de pago.
export async function POST(request: NextRequest) {
  const u = await usuarioDeToken(request);
  if (!u) return NextResponse.json({ error: "Inicia sesión de nuevo." }, { status: 401 });
  if (!mercadoPagoEnabled()) return NextResponse.json({ error: "Los pagos no están disponibles." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { terminos?: unknown };
  if (body.terminos !== TERMINOS_COMUNIDAD_V) {
    return NextResponse.json({ error: "Acepta los términos de la Comunidad para continuar." }, { status: 409 });
  }
  const db = getServiceClient();
  const m = await leerMiembro(db, u.userId);
  if (activo(m) && m?.mp_estado === "authorized") {
    return NextResponse.json({ error: "Ya eres miembro de la Comunidad." }, { status: 409 });
  }
  try {
    // Si quedó una suscripción anterior sin terminar (pago pendiente o cobro fallido), se cancela
    // antes de crear otra, para que no queden dos cobros mensuales activos.
    if (m?.mp_preapproval_id && m.mp_estado !== "cancelled") {
      await cancelarSuscripcion(m.mp_preapproval_id);
    }
    const pre = await crearSuscripcionComunidad({
      userId: u.userId,
      email: u.email,
      precio: PRECIO_COMUNIDAD,
      backUrl: `${request.nextUrl.origin}/comunidad?sub=ok`,
    });
    // Si vuelve después de cancelar, los cobros anteriores cuentan para los 3 meses del Método REST.
    const { error } = await db.from("comunidad_miembros").upsert({
      user_id: u.userId,
      email: u.email,
      mp_preapproval_id: pre.id,
      mp_estado: pre.status,
      hasta: m?.hasta ?? null,
      cobros_base: m?.cobros ?? 0,
      cobros: m?.cobros ?? 0,
      terminos_v: TERMINOS_COMUNIDAD_V,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    if (!pre.init_point) throw new Error("Mercado Pago no devolvió el enlace de pago.");
    return NextResponse.json({ url: pre.init_point });
  } catch (e) {
    await errorServidor("Comunidad: crear suscripción", e, { userId: u.userId });
    return NextResponse.json({ error: "No se pudo iniciar el pago. Inténtalo de nuevo." }, { status: 502 });
  }
}

// DELETE: cancela la renovación. Los beneficios siguen hasta la fecha ya pagada.
export async function DELETE(request: NextRequest) {
  const u = await usuarioDeToken(request);
  if (!u) return NextResponse.json({ error: "Inicia sesión de nuevo." }, { status: 401 });
  const db = getServiceClient();
  const m = await leerMiembro(db, u.userId);
  if (!m?.mp_preapproval_id) return NextResponse.json({ error: "No tienes una membresía." }, { status: 404 });
  try {
    await cancelarSuscripcion(m.mp_preapproval_id);
    await sincronizarComunidad(db, await leerSuscripcion(m.mp_preapproval_id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    await errorServidor("Comunidad: cancelar", e, { userId: u.userId });
    return NextResponse.json({ error: "No se pudo cancelar. Inténtalo de nuevo." }, { status: 502 });
  }
}
