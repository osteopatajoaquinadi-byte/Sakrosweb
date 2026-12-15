import { calendarNotificationsEnabled, emailFrom } from "@/lib/email";
import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { Resend } from "resend";
import { pagoSoloPrevio, paymentLinks, paymentProvider, programaRehab, siteConfig } from "@/lib/site-config";
import { bookingCreatedEmail, type BookingInfo, type PaymentPlan } from "@/lib/patient-emails";
import { PAYMENT_HOLD_MINUTES, createCheckout, mercadoPagoEnabled } from "@/lib/mercadopago";
import { releaseExpiredHolds } from "@/lib/payment-holds";
import { firstNameOf, formatBookingDate } from "@/lib/booking-emails";
import { sendProfessionalInvites } from "@/lib/calendar-invite";
import { precioReserva, usuarioDeToken } from "@/lib/comunidad";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      service_id,
      professional_id,
      booking_date,
      start_time,
      client_name,
      client_email,
      client_phone,
      payment_method,
      notes,
    } = body;

    // Validación básica
    if (
      !service_id ||
      !professional_id ||
      !booking_date ||
      !start_time ||
      !client_name ||
      !client_email
    ) {
      return NextResponse.json(
        { error: "Faltan campos obligatorios." },
        { status: 400 }
      );
    }

    const db = getServiceClient();
    await releaseExpiredHolds(db);

    // Obtener servicio para calcular end_time
    const { data: service } = await db
      .from("services")
      .select("id, name, slug, duration_minutes, price_clp")
      .eq("id", service_id)
      .single();

    if (!service) {
      return NextResponse.json(
        { error: "Servicio no encontrado." },
        { status: 404 }
      );
    }

    // Algunos servicios (ej. traumatología) no se pagan en la clínica.
    const soloPagoPrevio = pagoSoloPrevio.has(service.slug);
    if (soloPagoPrevio && payment_method !== "online_webpay" && payment_method !== "online_transfer") {
      return NextResponse.json(
        { error: "Esta consulta se paga antes de la atención: elige pago online o transferencia." },
        { status: 400 }
      );
    }

    // Calcular end_time
    const [h, m] = start_time.split(":").map(Number);
    const endMinutes = h * 60 + m + service.duration_minutes;
    const end_time = `${Math.floor(endMinutes / 60)
      .toString()
      .padStart(2, "0")}:${(endMinutes % 60).toString().padStart(2, "0")}`;

    // Verificar que el slot no esté ya tomado (race condition guard)
    const { data: existing } = await db
      .from("bookings")
      .select("id")
      .eq("professional_id", professional_id)
      .eq("booking_date", booking_date)
      .eq("start_time", start_time)
      .eq("status", "confirmed")
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "Esa hora ya fue reservada. Elige otra." },
        { status: 409 }
      );
    }

    // Obtener nombre del profesional
    const { data: professional } = await db
      .from("professionals")
      .select("name")
      .eq("id", professional_id)
      .single();

    // Comunidad Sakros: precio de miembro si el correo es de un miembro activo
    // (con tope de sesiones al mes). Los programas mantienen su precio.
    const isProgram = typeof notes === "string" && notes.startsWith("[Programa");
    const pr = isProgram
      ? { precio: service.price_clp, comunidad: false }
      : await precioReserva(db, {
          email: client_email,
          slug: service.slug,
          precioNormal: service.price_clp,
          fecha: booking_date,
          usuario: await usuarioDeToken(request),
        });

    // Crear la reserva
    const { data: booking, error: bookingErr } = await db
      .from("bookings")
      .insert({
        service_id,
        professional_id,
        booking_date,
        start_time,
        end_time,
        client_name,
        client_email,
        client_phone: client_phone || null,
        payment_method: payment_method || "in_clinic",
        payment_status: "pending",
        notes: notes || null,
        precio_clp: pr.precio,
        comunidad: pr.comunidad,
      })
      .select()
      .single();

    if (bookingErr) {
      console.error("Error creando reserva:", bookingErr);
      return NextResponse.json(
        { error: "No pudimos crear tu reserva. Intenta de nuevo." },
        { status: 500 }
      );
    }

    // Pago online con Mercado Pago: cobro propio de esta reserva, que se marca
    // pagada sola al recibir el aviso. Si no se paga en el plazo, la hora se
    // libera. Los programas y los servicios con link de Tuu siguen con link fijo.
    let paymentUrl: string | null = null;
    // Con precio de miembro, el link fijo cobraría el precio normal: siempre cobro propio.
    const fixedLink = pr.comunidad ? undefined : paymentLinks[service.slug];
    if (
      payment_method === "online_webpay" &&
      !isProgram &&
      (pr.comunidad || soloPagoPrevio || (fixedLink && paymentProvider(fixedLink) === "Mercado Pago")) &&
      mercadoPagoEnabled()
    ) {
      try {
        const expiresAt = new Date(Date.now() + PAYMENT_HOLD_MINUTES * 60_000);
        const checkout = await createCheckout({
          bookingId: booking.id,
          title: `${service.name} — Sakros`,
          amount: pr.precio,
          payerEmail: client_email,
          payerName: client_name,
          siteUrl: new URL(request.url).origin,
          expiresAt,
        });
        paymentUrl = checkout.url;
        await db
          .from("bookings")
          .update({ payment_provider_ref: checkout.id, payment_expires_at: expiresAt.toISOString() })
          .eq("id", booking.id);
      } catch (e) {
        // Sin cobro propio se ofrece el link fijo, como antes.
        console.error("Mercado Pago:", e);
      }
    }

    // Enviar email de confirmación al cliente
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey && calendarNotificationsEnabled()) {
      const resend = new Resend(apiKey);
      const dateFormatted = formatBookingDate(booking_date);

      const programKey = typeof notes === "string" && notes.startsWith("[Programa")
        ? (notes.includes("ISAPRE") ? "isapre" : "fonasa")
        : null;
      const program = programKey ? programaRehab[programKey] : null;
      const info: BookingInfo = {
        firstName: firstNameOf(client_name),
        service: service.name,
        professional: professional?.name ?? "",
        dateLabel: dateFormatted,
        start: start_time,
        end: end_time,
        priceClp: pr.precio,
        program: program ? { label: program.label, price: program.price } : undefined,
      };
      const fixedUrl = program ? program.cardUrl : fixedLink;
      const payUrl = paymentUrl ?? fixedUrl;
      const plan: PaymentPlan =
        payment_method === "online_webpay"
          ? {
              method: "online",
              provider: payUrl ? paymentProvider(payUrl) : "tarjeta",
              payUrl,
              holdHours: paymentUrl ? PAYMENT_HOLD_MINUTES / 60 : undefined,
            }
          : payment_method === "online_transfer"
          ? { method: "transfer" }
          : { method: "clinic" };
      const mail = bookingCreatedEmail(info, plan);

      await resend.emails.send({
        from: emailFrom("Sakros"),
        to: client_email,
        replyTo: siteConfig.email,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });

      // Notificación interna a Sakros
      await resend.emails.send({
        from: emailFrom("Sakros Web"),
        to: siteConfig.email,
        subject: `Nueva reserva — ${client_name} / ${service.name}`,
        text: [
          `Nueva reserva desde sakros.cl:`,
          "",
          `Cliente: ${client_name}`,
          `Email: ${client_email}`,
          `Teléfono: ${client_phone || "No indicado"}`,
          `Servicio: ${service.name}`,
          `Profesional: ${professional?.name ?? ""}`,
          `Fecha: ${dateFormatted}`,
          `Hora: ${start_time} - ${end_time}`,
          `Precio: ${"$" + pr.precio.toLocaleString("es-CL")}${pr.comunidad ? " (precio de miembro, Comunidad Sakros)" : ""}`,
          `Pago: ${payment_method === "online_webpay" ? "Online con tarjeta (verificar pago)" : payment_method === "online_transfer" ? "Transferencia (pendiente comprobante)" : "En clínica"}`,
          notes ? `Notas: ${notes}` : "",
        ].join("\n"),
      });
    }

    // La hora llega como invitación al calendario del profesional.
    await sendProfessionalInvites(db, [booking.id], "new");

    return NextResponse.json({ booking, payment_url: paymentUrl });
  } catch (error) {
    console.error("Error en /api/bookings:", error);
    return NextResponse.json(
      { error: "Error interno. Intenta por WhatsApp." },
      { status: 500 }
    );
  }
}
