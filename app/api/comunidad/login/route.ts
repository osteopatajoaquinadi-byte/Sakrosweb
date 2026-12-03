import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getServiceClient } from "@/lib/supabase";
import { emailFrom } from "@/lib/email";
import { renderBrandedEmail } from "@/lib/email-template";
import { errorServidor } from "@/lib/go-errores";

// Envía el enlace para entrar a la Comunidad Sakros (sakros.cl/comunidad). Es la
// misma cuenta que Sakros Go: con el mismo correo, una sesión sirve para ambas.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return NextResponse.json({ error: "Escribe un correo válido." }, { status: 400 });
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "El envío de correos no está configurado." }, { status: 503 });

  const db = getServiceClient();
  // Máximo 5 enlaces por correo al día.
  const h = createHash("md5").update("comunidad-login:" + email).digest("hex");
  const key = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
  const { data: permitido } = await db.rpc("go_usar", { p_user: key, p_max: 5 });
  if (permitido === false) {
    return NextResponse.json(
      { error: "Ya te enviamos varios enlaces hoy. Revisa tu correo (también en spam)." },
      { status: 429 },
    );
  }

  await db.auth.admin.createUser({ email, email_confirm: true }).catch(() => null);
  const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = data?.properties?.hashed_token;
  if (error || !tokenHash) {
    await errorServidor("Comunidad: generar enlace", error ?? "sin token");
    return NextResponse.json({ error: "No se pudo generar el enlace. Inténtalo de nuevo." }, { status: 500 });
  }

  const link = `${request.nextUrl.origin}/comunidad?th=${encodeURIComponent(tokenHash)}`;
  const { html, text } = renderBrandedEmail({
    preheader: "Tu enlace para entrar a la Comunidad Sakros",
    title: "Entra a la Comunidad Sakros",
    greeting: "Hola:",
    paragraphs: [
      "Toca el botón para entrar. El enlace sirve una sola vez y vence en una hora.",
      "Después tu sesión queda abierta en ese teléfono o computador: desde ahí reservas en sakros.cl con tu precio de miembro.",
      "Si no pediste este correo, puedes ignorarlo.",
    ],
    cta: { label: "Entrar a la Comunidad", href: link },
    closing: ["Equipo Sakros"],
  });
  const envio = await new Resend(apiKey).emails
    .send({ from: emailFrom("Comunidad Sakros"), to: email, subject: "Tu enlace para entrar a la Comunidad Sakros", html, text })
    .catch((e: unknown) => ({ error: e }));
  if (envio.error) {
    await errorServidor("Comunidad: enviar enlace", envio.error);
    return NextResponse.json({ error: "No se pudo enviar el correo. Inténtalo de nuevo más tarde." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
