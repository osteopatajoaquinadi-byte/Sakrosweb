// Comunidad Sakros: beneficios en el centro para quienes tienen la membresía activa
// (suscripción de Sakros Go con plan «comunidad»). Se reconoce al miembro por el correo
// con que entra a Sakros Go, el mismo que usa al reservar.
import { getServiceClient } from "@/lib/supabase";

type Db = ReturnType<typeof getServiceClient>;

// Para comparar correos con ilike sin que «_» o «%» actúen como comodines.
const literal = (s: string) => s.trim().toLowerCase().replace(/[\\%_]/g, "\\$&");

// Precio de miembro por servicio (slug de services).
export const PRECIO_MIEMBRO: Record<string, number> = {
  osteopatia: 35000,
  kinesiologia: 20000,
  "estudio-biomecanico": 35000, // plantillas
};

// Sesiones de Osteopatía y Kinesiología con precio de miembro por mes calendario.
export const TOPE_SESIONES_MES = 2;
const CON_TOPE = new Set(["osteopatia", "kinesiologia"]);

export async function esMiembroComunidad(db: Db, email: string): Promise<boolean> {
  const e = email.trim().toLowerCase();
  if (!e) return false;
  const { data: m } = await db.from("go_miembros").select("atleta").ilike("email", literal(e)).not("atleta", "is", null);
  const atletas = (m ?? []).map((x) => x.atleta as string);
  if (!atletas.length) return false;
  const { data: a } = await db
    .from("go_accesos")
    .select("hasta")
    .in("atleta", atletas)
    .eq("plan", "comunidad")
    .gt("hasta", new Date().toISOString());
  return !!a?.length;
}

// Precio que corresponde a esta reserva. Devuelve el precio de miembro si la persona es
// miembro activo y no superó el tope del mes de la reserva; si no, el precio normal.
export async function precioReserva(
  db: Db,
  p: { email: string; slug: string; precioNormal: number; fecha: string },
): Promise<{ precio: number; comunidad: boolean }> {
  const normal = { precio: p.precioNormal, comunidad: false };
  const miembro = PRECIO_MIEMBRO[p.slug];
  if (!miembro || miembro >= p.precioNormal) return normal;
  if (!(await esMiembroComunidad(db, p.email))) return normal;
  if (CON_TOPE.has(p.slug)) {
    const mes = p.fecha.slice(0, 7);
    const fin = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 1)).toISOString().slice(0, 10);
    const { data: sv } = await db.from("services").select("id").in("slug", [...CON_TOPE]);
    const { count } = await db
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .ilike("client_email", literal(p.email))
      .eq("comunidad", true)
      .in("service_id", (sv ?? []).map((x) => x.id))
      .neq("status", "cancelled")
      .gte("booking_date", `${mes}-01`)
      .lt("booking_date", fin);
    if ((count ?? 0) >= TOPE_SESIONES_MES) return normal;
  }
  return { precio: miembro, comunidad: true };
}
