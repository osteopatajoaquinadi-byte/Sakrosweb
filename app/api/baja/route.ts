import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getServiceClient } from "@/lib/supabase";
import { firmaValida, normalizarEmail } from "@/lib/campana";

// Darse de baja de las campañas por correo.
// GET muestra un botón de confirmación (los antivirus de correo abren los enlaces solos,
// así que la baja nunca se hace con solo abrirlo); POST la registra. POST también sirve
// para la baja en un clic de Gmail y Outlook (encabezado List-Unsubscribe-Post).

export const dynamic = "force-dynamic";

const pagina = (cuerpo: string) =>
  new NextResponse(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Correos de Sakros</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#F1F3F5;color:#15202B}main{max-width:460px;margin:12vh auto;padding:28px 24px;background:#fff;border:1px solid #D5DBE2;border-radius:16px;text-align:center}h1{font-size:1.3rem}p{color:#5A6672;line-height:1.6}button{font:inherit;font-weight:700;color:#fff;background:#C9402A;border:0;border-radius:999px;padding:12px 26px;cursor:pointer}a{color:#C9402A}</style></head>
<body><main>${cuerpo}</main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function datos(request: NextRequest) {
  const e = normalizarEmail(request.nextUrl.searchParams.get("e") ?? "");
  const t = request.nextUrl.searchParams.get("t") ?? "";
  return { e, t, ok: !!e && firmaValida(e, t) };
}

export async function GET(request: NextRequest) {
  const { e, t, ok } = datos(request);
  if (!ok) return pagina(`<h1>Enlace no válido</h1><p>Escríbenos por <a href="https://wa.me/56945399692">WhatsApp</a> y te sacamos de la lista.</p>`);
  return pagina(`<h1>¿Dejar de recibir correos de Sakros?</h1><p>${esc(e)} no recibirá más novedades ni campañas. Seguirás recibiendo los avisos de tus reservas.</p>
<form method="post" action="/api/baja?e=${encodeURIComponent(e)}&amp;t=${encodeURIComponent(t)}"><button type="submit">Darme de baja</button></form>`);
}

export async function POST(request: NextRequest) {
  const { e, ok } = datos(request);
  if (!ok) return NextResponse.json({ error: "Enlace no válido" }, { status: 400 });
  const { error } = await getServiceClient().from("correo_bajas").upsert({ email: e });
  if (error) return pagina(`<h1>No se pudo guardar</h1><p>Inténtalo de nuevo o escríbenos por <a href="https://wa.me/56945399692">WhatsApp</a>.</p>`);
  // También se marca en Resend, para que quede fuera de cualquier envío futuro desde allá.
  if (process.env.RESEND_API_KEY) {
    await new Resend(process.env.RESEND_API_KEY).contacts.update({ email: e, unsubscribed: true }).catch(() => null);
  }
  return pagina(`<h1>Listo</h1><p>No te enviaremos más novedades ni campañas a ${esc(e)}. Gracias por avisarnos.</p><p><a href="/">Volver a sakros.cl</a></p>`);
}
