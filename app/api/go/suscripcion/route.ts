import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { goMiembro } from "@/lib/go-auth";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { errorServidor } from "@/lib/go-errores";
import {
  TERMINOS_V,
  cancelarSuscripcion,
  crearSuscripcion,
  esCodigoFamilia,
  esPeriodo,
  esPlan,
  leerVenta,
  precioConPromo,
  precioDe,
  promoDe,
  sincronizarSuscripcion,
} from "@/lib/go-suscripcion";
import { PRECIO_GO_MIEMBRO, esMiembroActivo } from "@/lib/comunidad";

// POST: crea la suscripción mensual en Mercado Pago y devuelve el enlace de pago.
export async function POST(request: NextRequest) {
  const m = await goMiembro(request);
  if (!m || m.rol !== "cliente" || !m.atleta) {
    return NextResponse.json({ error: "Solo los clientes pueden suscribirse." }, { status: 403 });
  }
  if (!mercadoPagoEnabled()) {
    return NextResponse.json({ error: "Los pagos no están disponibles." }, { status: 503 });
  }
  const body = (await request.json().catch(() => ({}))) as { plan?: unknown; periodo?: unknown; codigo?: unknown };
  const plan = esPlan(body.plan) ? body.plan : "entrenamiento";
  const periodo = esPeriodo(body.periodo) ? body.periodo : "mes";
  const db = getServiceClient();
  const venta = await leerVenta(db);
  const promo = promoDe(body.codigo);
  if (body.codigo != null && body.codigo !== "" && !(esCodigoFamilia(body.codigo) && venta.familia) && !promo) {
    return NextResponse.json({ error: "El código no es válido o ya venció." }, { status: 400 });
  }
  if (plan === "prep" && (await esMiembroActivo(db, m.userId))) {
    return NextResponse.json({ error: "Prep ya viene incluido en tu membresía de la Comunidad Sakros." }, { status: 409 });
  }
  let precio = precioDe(venta, plan, periodo, esCodigoFamilia(body.codigo));
  // Miembros de la Comunidad Sakros: Entrenamiento mensual a precio de miembro.
  if (plan === "entrenamiento" && periodo === "mes" && precio >= 1000 && (await esMiembroActivo(db, m.userId))) {
    precio = Math.min(precio, PRECIO_GO_MIEMBRO);
  }
  // Código de alianza: descuento en los primeros meses (solo el pago mensual).
  const promoRef = promo && periodo === "mes" && precio >= 1000 ? { codigo: promo.codigo, meses: promo.meses, base: precio } : null;
  if (promoRef && promo) precio = precioConPromo(precio, promo);
  if (!venta.activo || precio < 1000) {
    return NextResponse.json({ error: "La suscripción todavía no está disponible." }, { status: 409 });
  }
  const { data: doc } = await db.from("go_docs").select("data").eq("path", "atletas").eq("id", m.atleta).maybeSingle();
  const terminos = (doc?.data as { terminos?: { v?: string } } | undefined)?.terminos;
  if (terminos?.v !== TERMINOS_V) {
    return NextResponse.json({ error: "Acepta los términos y el descargo de salud para continuar." }, { status: 409 });
  }
  const { data: a } = await db.from("go_accesos").select("hasta, mp_estado, plan").eq("atleta", m.atleta).maybeSingle();
  if (a?.mp_estado === "authorized" && a.hasta && new Date(a.hasta) > new Date()) {
    return NextResponse.json(
      {
        error:
          a.plan === plan
            ? "Ya tienes una suscripción activa."
            : "Para cambiar de plan, primero cancela la renovación del actual (tu acceso sigue hasta el fin del mes pagado) y después suscríbete al nuevo.",
      },
      { status: 409 },
    );
  }

  try {
    const pre = await crearSuscripcion({
      atleta: m.atleta,
      email: m.email,
      plan,
      periodo,
      precio,
      backUrl: `${request.nextUrl.origin}/go?sub=ok`,
      promo: promoRef,
    });
    await db.from("go_accesos").upsert({
      atleta: m.atleta,
      hasta: a?.hasta ?? null,
      mp_preapproval_id: pre.id,
      mp_estado: pre.status,
      precio,
      updated_at: new Date().toISOString(),
    });
    if (!pre.init_point) throw new Error("Mercado Pago no devolvió el enlace de pago.");
    return NextResponse.json({ url: pre.init_point });
  } catch (e) {
    console.error("Sakros Go, crear suscripción:", e);
    await errorServidor("Crear suscripción", e, m);
    return NextResponse.json({ error: "No se pudo iniciar el pago. Inténtalo de nuevo." }, { status: 502 });
  }
}

// DELETE: cancela la renovación. El acceso sigue hasta la fecha ya pagada.
export async function DELETE(request: NextRequest) {
  const m = await goMiembro(request);
  if (!m || m.rol !== "cliente" || !m.atleta) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const db = getServiceClient();
  const { data: a } = await db.from("go_accesos").select("mp_preapproval_id").eq("atleta", m.atleta).maybeSingle();
  if (!a?.mp_preapproval_id) return NextResponse.json({ error: "No tienes una suscripción." }, { status: 404 });
  try {
    await cancelarSuscripcion(a.mp_preapproval_id);
    await sincronizarSuscripcion(db, a.mp_preapproval_id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Sakros Go, cancelar suscripción:", e);
    await errorServidor("Cancelar suscripción", e, m);
    return NextResponse.json({ error: "No se pudo cancelar. Inténtalo de nuevo." }, { status: 502 });
  }
}
