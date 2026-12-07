import { createHash } from "node:crypto";
import { Resend } from "resend";
import { getServiceClient } from "@/lib/supabase";
import { emailFrom } from "@/lib/email";
import { renderBrandedEmail } from "@/lib/email-template";
import { siteConfig } from "@/lib/site-config";

type Db = ReturnType<typeof getServiceClient>;

// Aviso por correo a Joaquín cuando alguien se suscribe o cancela Sakros Go o la
// Comunidad. `clave` evita repetirlo: Mercado Pago manda varias notificaciones por
// la misma suscripción y pueden llegar a la vez; con la misma clave sale una vez al día.
export async function avisarDueno(
  db: Db,
  p: { clave: string; marca: "sakros" | "go"; asunto: string; titulo: string; parrafos: string[] }
) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  const hx = createHash("md5").update("aviso-dueno:" + p.clave).digest("hex");
  const id = `${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20, 32)}`;
  const { data: permitido } = await db.rpc("go_usar", { p_user: id, p_max: 1 });
  if (permitido === false) return;
  const { html, text } = renderBrandedEmail({
    marca: p.marca,
    preheader: p.titulo,
    title: p.titulo,
    greeting: "Hola:",
    paragraphs: p.parrafos.filter(Boolean),
    closing: [p.marca === "go" ? "Sakros Go" : "Comunidad Sakros"],
  });
  const to = process.env.GO_ALERTAS_EMAIL || siteConfig.email;
  const r = await new Resend(apiKey).emails.send({
    from: emailFrom(p.marca === "go" ? "Sakros Go" : "Comunidad Sakros"),
    to,
    subject: p.asunto,
    html,
    text,
  });
  if (r.error) throw new Error(r.error.message);
}

export const pesos = (n: number | null | undefined) => (n == null ? "monto sin dato" : `$${n.toLocaleString("es-CL")}`);
