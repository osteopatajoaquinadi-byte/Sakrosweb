import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { requireStaff } from "@/lib/equipo-auth";

// Crea (o encuentra) la ficha del paciente de una reserva y la vincula.
// Busca primero una ficha existente por RUT, correo o teléfono; si la
// encuentra, completa los datos de contacto que le falten.
export async function POST(request: NextRequest) {
  const { user, denied } = requireStaff(request, "pacientes");
  if (denied) return denied;

  const { booking_id } = await request.json().catch(() => ({}));
  if (!booking_id) return NextResponse.json({ error: "Falta la reserva." }, { status: 400 });

  const db = getServiceClient();
  const { data: b } = await db
    .from("bookings")
    .select("id, client_name, client_email, client_phone, client_rut, fichas_patient_id")
    .eq("id", booking_id)
    .single();
  if (!b) return NextResponse.json({ error: "Reserva no encontrada." }, { status: 404 });
  if (b.fichas_patient_id) return NextResponse.json({ patient_id: b.fichas_patient_id });

  const email = (b.client_email || "").trim().toLowerCase() || null;
  const phone = (b.client_phone || "").trim() || null;
  const rut = (b.client_rut || "").trim() || null;

  let patientId: string | null = null;
  for (const [col, val] of [["rut", rut], ["email", email], ["phone", phone]] as const) {
    if (patientId || !val) continue;
    const { data } = await db.from("fichas_patients").select("id, rut, email, phone").eq(col, val).limit(1);
    const m = data?.[0];
    if (m) {
      patientId = m.id;
      const completar: Record<string, string> = {};
      if (!m.rut && rut) completar.rut = rut;
      if (!m.email && email) completar.email = email;
      if (!m.phone && phone) completar.phone = phone;
      if (Object.keys(completar).length) {
        await db.from("fichas_patients").update({ ...completar, updated_at: new Date().toISOString() }).eq("id", m.id);
      }
    }
  }

  if (!patientId) {
    const { data: created, error } = await db
      .from("fichas_patients")
      .insert({
        name: (b.client_name || "").trim() || "Paciente sin nombre",
        rut,
        email,
        phone,
        created_by: user.username,
        notes: "Creado desde una cita del calendario",
      })
      .select("id")
      .single();
    if (error || !created) {
      console.error("Crear ficha desde reserva", booking_id, error?.message);
      return NextResponse.json({ error: "No se pudo crear la ficha." }, { status: 500 });
    }
    patientId = created.id;
  }

  const { error: e2 } = await db
    .from("bookings")
    .update({ ficha_patient_id: patientId, fichas_patient_id: patientId })
    .eq("id", booking_id);
  if (e2) {
    console.error("Vincular ficha a reserva", booking_id, e2.message);
    return NextResponse.json({ error: "No se pudo vincular la ficha." }, { status: 500 });
  }

  return NextResponse.json({ patient_id: patientId });
}
