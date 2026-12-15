// Sakros Go: suscripción mensual o anual con Mercado Pago (suscripciones sin plan,
// "preapproval"). Cada cobro aprobado deja el acceso activo un mes (o 12 meses, si es
// anual) desde la fecha del cobro; el mes corre igual aunque no se completen los
// entrenamientos. Usa la misma cuenta que los pagos de reservas
// (MP_ACCESS_TOKEN).
import { getServiceClient } from "@/lib/supabase";
import { avisarDueno, pesos } from "@/lib/aviso-dueno";
import { errorServidor } from "@/lib/go-errores";

const API = "https://api.mercadopago.com";

// Versión vigente de los términos (public/go/terminos.html). Si cambian,
// súbela: se pedirá aceptarlos de nuevo antes de pagar.
export const TERMINOS_V = "2026-12";
type Db = ReturnType<typeof getServiceClient>;

async function mp<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Pago ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export type Preapproval = {
  id: string;
  status: string; // pending, authorized, paused, cancelled
  external_reference?: string | null;
  payer_email?: string | null;
  init_point?: string;
  next_payment_date?: string | null;
  auto_recurring?: { transaction_amount?: number };
  summarized?: { last_charged_date?: string | null; charged_quantity?: number | null } | null;
};

// Dos planes: Prep (25 min de movilidad y preparación) y Entrenamiento (programas
// completos; incluye Prep).
export type Plan = "prep" | "entrenamiento";
export const esPlan = (v: unknown): v is Plan => v === "prep" || v === "entrenamiento";
export type Periodo = "mes" | "anual";
export const esPeriodo = (v: unknown): v is Periodo => v === "mes" || v === "anual";
export type Venta = {
  precio: number;
  precioPrep: number;
  precioAnual: number;
  precioPrepAnual: number;
  // Precio beta: la app aún muestra animaciones en algunos ejercicios mientras se graban los videos.
  beta: boolean;
  activo: boolean;
  // Precio familia Sakros (pacientes del centro): config/venta.familia, con código y fecha de término.
  familia: { precio: number; precioPrep: number; precioAnual: number; precioPrepAnual: number; hasta: string } | null;
};

// Precios y estado de la venta: los define el coach en la app (config/venta).
// precio = Entrenamiento mensual; precioPrep = Prep mensual; *Anual = pago anual (0 = sin plan anual).
export async function leerVenta(db: Db): Promise<Venta> {
  const { data } = await db.from("go_docs").select("data").eq("path", "config").eq("id", "venta").maybeSingle();
  const v = (data?.data ?? {}) as Record<string, unknown>;
  const n = (x: unknown) => Math.round(Number(x) || 0);
  const precio = n(v.precio);
  return {
    precio,
    precioPrep: n(v.precioPrep),
    precioAnual: n(v.precioAnual),
    precioPrepAnual: n(v.precioPrepAnual),
    beta: v.beta === true,
    activo: v.activo === true && precio >= 1000,
    familia: leerFamilia(v.familia),
  };
}

// Código del precio familia Sakros. No se muestra en la app: lo valida solo el servidor.
const FAMILIA_CODIGO = "FAMILIASAKROS";
export const esCodigoFamilia = (c: unknown) =>
  typeof c === "string" && c.trim().toUpperCase() === FAMILIA_CODIGO;

// Códigos de alianzas (por ejemplo, un torneo): descuento en % sobre el precio mensual durante
// los primeros `meses` cobros. Después, la suscripción vuelve sola al precio sin descuento
// (sincronizarSuscripcion). `hasta`: último momento para suscribirse con el código.
const PROMOS: Record<string, { descuento: number; meses: number; hasta: string; nombre: string }> = {
  VOLEYAM: { descuento: 10, meses: 1, hasta: "2027-01-01T00:00:00-03:00", nombre: "Voley AM" },
};
export type Promo = { codigo: string; descuento: number; meses: number; nombre: string };
export function promoDe(c: unknown): Promo | null {
  if (typeof c !== "string") return null;
  const codigo = c.trim().toUpperCase();
  const p = PROMOS[codigo];
  if (!p || !(Date.parse(p.hasta) > Date.now())) return null;
  return { codigo, descuento: p.descuento, meses: p.meses, nombre: p.nombre };
}
// Redondeado a la decena: $20.990 con 10 % → $18.890.
export const precioConPromo = (precio: number, p: Promo) => Math.round((precio * (100 - p.descuento)) / 1000) * 10;

function leerFamilia(x: unknown): Venta["familia"] {
  if (!x || typeof x !== "object") return null;
  const f = x as Record<string, unknown>;
  const n = (y: unknown) => Math.round(Number(y) || 0);
  const hasta = typeof f.hasta === "string" ? f.hasta : "";
  if (!hasta || !(Date.parse(hasta) > Date.now()) || n(f.precio) < 1000) return null;
  return {
    precio: n(f.precio),
    precioPrep: n(f.precioPrep),
    precioAnual: n(f.precioAnual),
    precioPrepAnual: n(f.precioPrepAnual),
    hasta,
  };
}

export function precioDe(venta: Venta, plan: Plan, periodo: Periodo = "mes", familia = false): number {
  const k =
    periodo === "anual"
      ? plan === "prep" ? "precioPrepAnual" : "precioAnual"
      : plan === "prep" ? "precioPrep" : "precio";
  const base = venta[k];
  // Con el código familia vale el precio familia, salvo que el general sea más bajo.
  const fam = familia && venta.familia ? venta.familia[k] : 0;
  return fam >= 1000 && (base < 1000 || fam < base) ? fam : base;
}

// external_reference: "go:{atleta}" (Entrenamiento mensual, también las antiguas), con "|prep" para Prep
// y "|anual" para el pago anual (ej. "go:abc|prep|anual"). Con un código de alianza se agrega
// "|promo:CÓDIGO:meses:precioSinDescuento" (ej. "go:abc|promo:VOLEYAM:1:20990").
type PromoRef = { codigo: string; meses: number; base: number };
function leerReferencia(ref: string): { atleta: string; plan: Plan; periodo: Periodo; promo: PromoRef | null } | null {
  if (!ref.startsWith("go:")) return null;
  const [atleta, ...resto] = ref.slice(3).split("|");
  if (!atleta) return null;
  const pr = resto.find((x) => x.startsWith("promo:"))?.split(":");
  const promo = pr && pr.length === 4 && +pr[2] > 0 && +pr[3] >= 1000 ? { codigo: pr[1], meses: +pr[2], base: Math.round(+pr[3]) } : null;
  return { atleta, plan: resto.includes("prep") ? "prep" : "entrenamiento", periodo: resto.includes("anual") ? "anual" : "mes", promo };
}

export function crearSuscripcion(p: {
  atleta: string;
  email: string;
  plan: Plan;
  periodo?: Periodo;
  precio: number;
  backUrl: string;
  promo?: PromoRef | null;
}): Promise<Preapproval> {
  const anual = p.periodo === "anual";
  const promo = p.promo ? `|promo:${p.promo.codigo}:${p.promo.meses}:${p.promo.base}` : "";
  return mp<Preapproval>("/preapproval", {
    method: "POST",
    body: JSON.stringify({
      reason: `Sakros Go ${p.plan === "prep" ? "Prep" : "Entrenamiento"} · suscripción ${anual ? "anual" : "mensual"}`,
      external_reference: `go:${p.atleta}${p.plan === "prep" ? "|prep" : ""}${anual ? "|anual" : ""}${promo}`,
      payer_email: p.email,
      back_url: p.backUrl,
      status: "pending",
      auto_recurring: {
        frequency: anual ? 12 : 1,
        frequency_type: "months",
        transaction_amount: p.precio,
        currency_id: "CLP",
      },
    }),
  });
}

export function leerSuscripcion(id: string): Promise<Preapproval> {
  return mp<Preapproval>(`/preapproval/${encodeURIComponent(id)}`);
}

export function cancelarSuscripcion(id: string): Promise<Preapproval> {
  return mp<Preapproval>(`/preapproval/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ status: "cancelled" }),
  });
}

export async function preapprovalDeCobro(authorizedPaymentId: string): Promise<string | null> {
  const ap = await mp<{ preapproval_id?: string }>(`/authorized_payments/${encodeURIComponent(authorizedPaymentId)}`);
  return ap.preapproval_id ?? null;
}

function sumarMeses(fecha: Date, meses: number): Date {
  const d = new Date(fecha);
  d.setMonth(d.getMonth() + meses);
  return d;
}

// Consulta la suscripción en Mercado Pago y actualiza go_accesos. Es
// idempotente: el acceso dura hasta un mes (12 si es anual) después del último cobro.
export async function sincronizarSuscripcion(db: Db, preapprovalId: string) {
  const pre = await leerSuscripcion(preapprovalId);
  const r = leerReferencia(pre.external_reference ?? "");
  if (!r) return null;
  const { atleta, plan, periodo } = r;

  // Código de alianza: después de los cobros con descuento, vuelve al precio sin descuento.
  let monto = pre.auto_recurring?.transaction_amount ? Math.round(pre.auto_recurring.transaction_amount) : null;
  if (r.promo && pre.status === "authorized" && (pre.summarized?.charged_quantity ?? 0) >= r.promo.meses && monto !== null && monto < r.promo.base) {
    await cambiarMontoSuscripcion(pre.id, r.promo.base);
    monto = r.promo.base;
  }

  const { data: actual } = await db.from("go_accesos").select("hasta, origen, mp_estado, mp_preapproval_id").eq("atleta", atleta).maybeSingle();
  let hasta = actual?.hasta ? new Date(actual.hasta) : null;

  const ultimo = pre.summarized?.last_charged_date ? new Date(pre.summarized.last_charged_date) : null;
  if (ultimo && !isNaN(+ultimo)) {
    const nuevo = sumarMeses(ultimo, periodo === "anual" ? 12 : 1);
    nuevo.setDate(nuevo.getDate() + 1); // un día de margen para el siguiente cobro
    if (!hasta || nuevo > hasta) hasta = nuevo;
  } else if (pre.status === "authorized") {
    // Autorizada pero el primer cobro aún no se procesa: acceso provisorio.
    const prov = new Date(Date.now() + 3 * 86400000);
    if (!hasta || prov > hasta) hasta = prov;
  }

  await db.from("go_accesos").upsert({
    atleta,
    hasta: hasta ? hasta.toISOString() : null,
    origen: ultimo || !actual?.origen ? "mercadopago" : actual.origen,
    mp_preapproval_id: pre.id,
    mp_estado: pre.status,
    plan,
    precio: monto,
    updated_at: new Date().toISOString(),
  });

  // Aviso a Joaquín: suscripción nueva o cancelada (solo al cambiar de estado).
  const antes = actual?.mp_preapproval_id === pre.id ? actual?.mp_estado : null;
  const nueva = pre.status === "authorized" && antes !== "authorized";
  const cancelada = pre.status === "cancelled" && antes === "authorized";
  if (nueva || cancelada) {
    const { data: doc } = await db.from("go_docs").select("data").eq("path", "atletas").eq("id", atleta).maybeSingle();
    const d = (doc?.data ?? {}) as { nombre?: unknown; email?: unknown };
    const nombre = String(d.nombre || "Un cliente").slice(0, 80);
    const email = String(d.email || pre.payer_email || "sin correo");
    const nomPlan = `${plan === "prep" ? "Prep" : "Entrenamiento"} ${periodo === "anual" ? "anual" : "mensual"}`;
    await avisarDueno(db, {
      clave: `go:${pre.id}:${pre.status}`,
      marca: "go",
      asunto: nueva ? `Sakros Go: nueva suscripción · ${nombre}` : `Sakros Go: canceló la suscripción · ${nombre}`,
      titulo: nueva ? "Nueva suscripción a Sakros Go" : "Cancelación en Sakros Go",
      parrafos: nueva
        ? [`${nombre} (${email}) se suscribió a Sakros Go ${nomPlan} por ${pesos(monto)}${r.promo ? ` con un código de descuento` : ""}.`, "Lo ves en Sakros Go, en tu lista de atletas."]
        : [`${nombre} (${email}) canceló su suscripción a Sakros Go ${nomPlan}.`, hasta ? `Mantiene el acceso hasta el ${hasta.toLocaleDateString("es-CL", { timeZone: "America/Santiago" })}.` : ""],
    }).catch((e) => errorServidor("Aviso de suscripción Sakros Go", e));
  }
  return { atleta, hasta, estado: pre.status, plan };
}

export async function accesoActivo(db: Db, atleta: string | null, userId?: string | null): Promise<boolean> {
  if (!atleta) return false;
  const { data } = await db.from("go_accesos").select("hasta").eq("atleta", atleta).maybeSingle();
  if (!!data?.hasta && new Date(data.hasta) > new Date()) return true;
  return !!(await prepComunidadHasta(db, userId));
}

// Los miembros activos de la Comunidad Sakros tienen Sakros Go Prep incluido mientras sigan en la
// Comunidad. Todo lo que se planifica (Entrenamiento) se paga, a precio de miembro. Devuelve hasta
// cuándo vale (el fin del mes pagado de la Comunidad) o null.
export async function prepComunidadHasta(db: Db, userId?: string | null): Promise<string | null> {
  if (!userId) return null;
  const { data } = await db.from("comunidad_miembros").select("hasta").eq("user_id", userId).maybeSingle();
  const hasta = (data as { hasta?: string | null } | null)?.hasta ?? null;
  return hasta && new Date(hasta) > new Date() ? hasta : null;
}

// Suscripción mensual de la Comunidad Sakros (sakros.cl/comunidad). Misma cuenta de
// Mercado Pago; external_reference "comunidad:{user_id}".
export function crearSuscripcionComunidad(p: {
  userId: string;
  email: string;
  precio: number;
  backUrl: string;
}): Promise<Preapproval> {
  return mp<Preapproval>("/preapproval", {
    method: "POST",
    body: JSON.stringify({
      reason: "Comunidad Sakros · membresía mensual",
      external_reference: `comunidad:${p.userId}`,
      payer_email: p.email,
      back_url: p.backUrl,
      status: "pending",
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: p.precio, currency_id: "CLP" },
    }),
  });
}

// Cambia el monto de los cobros siguientes (p. ej. Sakros Go vuelve al precio normal
// cuando termina la membresía de la Comunidad).
export function cambiarMontoSuscripcion(id: string, monto: number): Promise<Preapproval> {
  return mp<Preapproval>(`/preapproval/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ auto_recurring: { transaction_amount: monto, currency_id: "CLP" } }),
  });
}
