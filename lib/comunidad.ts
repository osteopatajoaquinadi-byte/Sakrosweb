// Comunidad Sakros: beneficios en el centro para quienes tienen la membresía activa
// (suscripción de Sakros Go con plan «comunidad»). Al reservar en sakros.cl, el precio
// de miembro exige la sesión de Sakros Go abierta en ese navegador (no basta el correo:
// cualquiera podría escribir el de un miembro) y que el correo de la reserva sea el suyo.
import { getServiceClient } from "@/lib/supabase";
import type { GoMiembro } from "@/lib/go-auth";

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

export async function esMiembroComunidad(db: Db, atleta: string): Promise<boolean> {
  const { data: a } = await db
    .from("go_accesos")
    .select("hasta")
    .eq("atleta", atleta)
    .eq("plan", "comunidad")
    .gt("hasta", new Date().toISOString())
    .maybeSingle();
  return !!a;
}

// Precio que corresponde a esta reserva. Devuelve el precio de miembro si la persona es
// miembro activo y no superó el tope del mes de la reserva; si no, el precio normal.
export async function precioReserva(
  db: Db,
  p: { email: string; slug: string; precioNormal: number; fecha: string; sesion: GoMiembro | null },
): Promise<{ precio: number; comunidad: boolean }> {
  const normal = { precio: p.precioNormal, comunidad: false };
  const miembro = PRECIO_MIEMBRO[p.slug];
  if (!miembro || miembro >= p.precioNormal) return normal;
  const s = p.sesion;
  if (!s || s.rol !== "cliente" || !s.atleta) return normal;
  if (s.email.trim().toLowerCase() !== p.email.trim().toLowerCase()) return normal;
  if (!(await esMiembroComunidad(db, s.atleta))) return normal;
  if (CON_TOPE.has(p.slug)) {
    const mes = p.fecha.slice(0, 7);
    const fin = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 1)).toISOString().slice(0, 10);
    const { data: sv, error: errSv } = await db.from("services").select("id").in("slug", [...CON_TOPE]);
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
    if (error || count === null || count >= TOPE_SESIONES_MES) return normal;
  }
  return { precio: miembro, comunidad: true };
}
