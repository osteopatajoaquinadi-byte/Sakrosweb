import crypto from "crypto";
import { promises as dns } from "dns";
import { Resend } from "resend";
import type { SupabaseClient } from "@supabase/supabase-js";
import { siteConfig } from "@/lib/site-config";

// Campaña de lanzamiento de la Comunidad Sakros a pacientes.
// Se envía como correos individuales (plan Transactional de Resend, sin tope de contactos),
// en tandas diarias desde el cron, solo si está activada en go_docs config/campana.
// Cada correo lleva su enlace para darse de baja (/api/baja) y los encabezados List-Unsubscribe.

type Db = SupabaseClient;

export const CAMPANA_ID = "comunidad-2026-12";
// Segmento «Pacientes Sakros (todos)» de Resend: la lista de pacientes.
const SEGMENTO = "60103fb3-f3f2-438b-bb4f-4610b6829ce6";
const POR_DIA = 500;
const FROM = "Joaquín Adi · Sakros <comunidad@sakros.cl>";
const REPLY_TO = "sakrosvina@gmail.com";
export const ASUNTO = "Para facilitar tu progreso en casa: la Comunidad Sakros";

function secreto(): string {
  const s = process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Falta CRON_SECRET para firmar los enlaces de baja.");
  return s;
}

export function normalizarEmail(e: string): string {
  return String(e || "").trim().toLowerCase();
}

export function firmaBaja(email: string): string {
  return crypto.createHmac("sha256", secreto()).update(`baja:${normalizarEmail(email)}`).digest("hex").slice(0, 32);
}

export function firmaValida(email: string, t: string): boolean {
  const a = Buffer.from(firmaBaja(email));
  const b = Buffer.from(String(t || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function urlBaja(email: string): string {
  const e = normalizarEmail(email);
  return `${siteConfig.url}/api/baja?e=${encodeURIComponent(e)}&t=${firmaBaja(e)}`;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function nombreDe(first: string | null | undefined): string {
  const n = String(first || "").trim().split(/\s+/)[0] || "";
  if (!n || n.length > 30) return "";
  return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
}

const P = '<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#5A6672">';
const H = '<p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#15202B">';
const UL = '<ul style="margin:0 0 18px;padding-left:20px;color:#5A6672;font-size:14px;line-height:1.7">';
const B = '<strong style="color:#15202B">';

export function correoComunidad(first: string | null | undefined, email: string): { html: string; text: string } {
  const nombre = nombreDe(first);
  const hola = nombre ? `Hola, ${nombre}:` : "Hola:";
  const baja = urlBaja(email);
  const url = `${siteConfig.url}/comunidad`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ASUNTO}</title></head>
<body style="margin:0;padding:0;background:#F1F3F5;font-family:Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">Una membresía para facilitar tu progreso en casa: dormir mejor y seguir moviéndote.</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F3F5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #D5DBE2">
<tr><td style="padding:24px 28px 18px;text-align:center;border-bottom:4px solid #C9402A"><a href="${url}" style="text-decoration:none;color:#15202B"><img src="${siteConfig.url}/images/logo-sakros-email.png" width="80" height="34" alt="Sakros" style="display:inline-block;vertical-align:middle;border:0;height:34px;width:auto"><span style="display:inline-block;vertical-align:middle;margin-left:12px;font-size:22px;font-weight:800;letter-spacing:-.3px;color:#C9402A">Comunidad</span></a></td></tr>
<tr><td style="padding:28px 28px 8px">
<div style="margin:0 0 14px"><span style="display:inline-block;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.3px;background:#F8E3DE;color:#9E3020;border:1px solid #F0C4B8">Comunidad Sakros</span></div>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#15202B">${ASUNTO}</h1>
<img src="${siteConfig.url}/comunidad/flexor-brazos-arriba.jpg" alt="Joaquín haciendo una movilidad de flexor de cadera en Sakros" width="504" style="display:block;width:100%;max-width:504px;height:auto;border:0;border-radius:12px;margin:0 0 18px">
${P}${esc(hola)}</p>
${P}Muchas gracias por haber confiado en Sakros para tu rehabilitación.</p>
${P}Probablemente en la consulta aprendiste a cambiar algunos hábitos, a gestionar el estrés o a hacer ejercicios de movilidad que te recomendamos. Sabemos que cuesta ponerlo en práctica cuando no tienes una guía.</p>
${P}Por eso creamos la Comunidad Sakros, una membresía para acompañarte en casa con la misma metodología que usamos en el centro.</p>
${H}Hoy te acompaña en dos frentes</p>${UL}<li>${B}Si duermes mal:</strong> el Método REST, mi programa para mejorar el sueño, con su plataforma y sus checklists. Viene incluido y queda tuyo si mantienes la membresía al menos 3 meses.</li><li>${B}Si quieres moverte mejor y seguir entrenando:</strong> Sakros Go Entrenamiento, con tus rutinas guiadas, a $12.500 al mes para miembros.</li></ul>
${H}Además</p>${UL}<li>Precio de miembro en osteopatía, kinesiología, posturología clínica y estudio biomecánico, para cuando necesites volver al centro.</li><li>Cada mes, una charla con Joaquín o con Anikken de 15 a 30 minutos y un video explicativo de unos 5 minutos con la evidencia del tema.</li><li>3 consultas al mes por WhatsApp para resolver dudas sobre tus ejercicios o molestias.</li></ul>
${P}La membresía cuesta $14.990 al mes y puedes cancelarla cuando quieras desde tu cuenta.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 22px"><tr><td style="border-radius:999px;background:#C9402A"><a href="${url}" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">Conocer la Comunidad Sakros</a></td></tr></table>
${P}Próximamente sumaremos más novedades para acompañarte en casa.</p>
${P}Un abrazo,</p><p style="margin:0;font-size:15px;line-height:1.6;color:#5A6672">Joaquín Adi, kinesiólogo y osteópata</p><p style="margin:0;font-size:15px;line-height:1.6;color:#15202B;font-weight:700">Sakros</p>
</td></tr>
<tr><td style="padding:24px 28px 28px"></td></tr>
<tr><td style="padding:18px 28px;background:#F7F8FA;border-top:1px solid #D5DBE2;font-size:12px;line-height:1.7;color:#5A6672;text-align:center">
<strong style="color:#15202B">Sakros</strong> · Osteopatía, kinesiología y posturología<br>
9 Norte 555, Edificio Emporium, Of. 201, Viña del Mar<br>
<a href="https://wa.me/56945399692" style="color:#C9402A;text-decoration:none">WhatsApp +56 9 4539 9692</a> · <a href="https://www.instagram.com/sakros_salud" style="color:#C9402A;text-decoration:none">Instagram</a> · <a href="${siteConfig.url}" style="color:#C9402A;text-decoration:none">sakros.cl</a>
</td></tr>
</table></td></tr></table><p style="margin:16px 0 24px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5A6672">Recibes este correo porque te atendiste en Sakros. <a href="${esc(baja)}" style="color:#5A6672">Darte de baja</a></p></body></html>`;
  const text = `${ASUNTO}

${hola}

Muchas gracias por haber confiado en Sakros para tu rehabilitación.

Probablemente en la consulta aprendiste a cambiar algunos hábitos, a gestionar el estrés o a hacer ejercicios de movilidad que te recomendamos. Sabemos que cuesta ponerlo en práctica cuando no tienes una guía.

Por eso creamos la Comunidad Sakros, una membresía para acompañarte en casa con la misma metodología que usamos en el centro.

Hoy te acompaña en dos frentes
  - Si duermes mal: el Método REST, mi programa para mejorar el sueño, con su plataforma y sus checklists. Viene incluido y queda tuyo si mantienes la membresía al menos 3 meses.
  - Si quieres moverte mejor y seguir entrenando: Sakros Go Entrenamiento, con tus rutinas guiadas, a $12.500 al mes para miembros.

Además
  - Precio de miembro en osteopatía, kinesiología, posturología clínica y estudio biomecánico, para cuando necesites volver al centro.
  - Cada mes, una charla con Joaquín o con Anikken de 15 a 30 minutos y un video explicativo de unos 5 minutos con la evidencia del tema.
  - 3 consultas al mes por WhatsApp para resolver dudas sobre tus ejercicios o molestias.

La membresía cuesta $14.990 al mes y puedes cancelarla cuando quieras desde tu cuenta.

Conocer la Comunidad Sakros: ${url}

Próximamente sumaremos más novedades para acompañarte en casa.

Un abrazo,
Joaquín Adi, kinesiólogo y osteópata
Sakros

—
Sakros · 9 Norte 555, Edificio Emporium, Of. 201, Viña del Mar
WhatsApp +56 9 4539 9692 · ${siteConfig.url}

Recibes este correo porque te atendiste en Sakros. Darte de baja: ${baja}
`;
  return { html, text };
}


// ── Limpieza de la lista ────────────────────────────────────────────────────
// La lista viene de un import antiguo: hay direcciones mal escritas o que ya no existen.
// Cada rebote daña la reputación del dominio y, sobre ~4 %, Resend puede pausar la cuenta
// (también los recordatorios de citas). Antes de enviar se omiten las que no pueden llegar.

const DOMINIOS_MAL_ESCRITOS = new Set([
  "gmial.com", "gmal.com", "gmai.com", "gamil.com", "gnail.com", "gmail.co", "gmail.con", "gmail.cl", "gmail.om", "gmail.cm", "gmaill.com", "gmail.comm", "gmail.es", "gmali.com", "gmeil.com",
  "hotmial.com", "hotmal.com", "hotmai.com", "hotamil.com", "hotmail.con", "hotmail.co", "hotmail.om", "hotmil.com", "homail.com", "htmail.com",
  "yahoo.con", "yaho.com", "yahooo.com", "yahoo.co", "outlok.com", "outlook.con", "outloo.com", "iclod.com", "icloud.con",
]);

// Motivo para omitir una dirección, o null si se puede enviar. Sin consultas de red.
export function motivoInvalido(email: string): string | null {
  const e = normalizarEmail(email);
  const m = /^([a-z0-9._%+'-]+)@([a-z0-9-]+(\.[a-z0-9-]+)+)$/.exec(e);
  if (!m) return "formato";
  const [, local, dominio] = m;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return "formato";
  if (DOMINIOS_MAL_ESCRITOS.has(dominio)) return "dominio mal escrito";
  if (dominio === "gmail.com" || dominio === "googlemail.com") {
    // Gmail: solo letras, números y puntos; entre 6 y 30 caracteres sin contar puntos.
    const u = local.split("+")[0];
    const n = u.replace(/\./g, "").length;
    if (!/^[a-z0-9.]+$/.test(u) || n < 6 || n > 30) return "usuario de gmail imposible";
  }
  return null;
}

const DOMINIOS_CONOCIDOS = new Set(["gmail.com", "hotmail.com", "hotmail.es", "outlook.com", "outlook.es", "live.cl", "live.com", "yahoo.com", "yahoo.es", "icloud.com", "me.com"]);

// Dominios sin servidor de correo (sin MX): todo lo que se les envía rebota.
async function dominiosSinCorreo(dominios: string[]): Promise<Set<string>> {
  const sin = new Set<string>();
  // Si el DNS del servidor no responde bien (ni gmail.com resuelve), no se descarta nada.
  const control = await dns.resolveMx("gmail.com").catch(() => []);
  if (!control.length) return sin;
  const pendientes = dominios.filter((d) => !DOMINIOS_CONOCIDOS.has(d));
  for (let i = 0; i < pendientes.length; i += 20) {
    await Promise.all(
      pendientes.slice(i, i + 20).map(async (d) => {
        try {
          const mx = await Promise.race([
            dns.resolveMx(d),
            new Promise<null>((ok) => setTimeout(() => ok(null), 4000)),
          ]);
          if (Array.isArray(mx) && !mx.some((x) => x.exchange && x.exchange !== ".")) sin.add(d);
        } catch (err) {
          const code = (err as { code?: string }).code;
          if (code === "ENOTFOUND" || code === "ENODATA") sin.add(d); // timeout u otros errores: se envía igual
        }
      }),
    );
  }
  // Salvaguarda: si fallan demasiados dominios, el problema es la consulta y no la lista.
  if (pendientes.length && sin.size > pendientes.length * 0.3) return new Set<string>();
  return sin;
}

type Contacto = { email: string; first_name: string | null; unsubscribed: boolean };

async function contactosDelSegmento(resend: Resend): Promise<Contacto[]> {
  const out: Contacto[] = [];
  let after: string | undefined;
  for (let i = 0; i < 200; i++) {
    const r = await resend.contacts.list(after ? { segmentId: SEGMENTO, limit: 100, after } : { segmentId: SEGMENTO, limit: 100 });
    if (r.error) throw new Error(r.error.message);
    const data = r.data?.data ?? [];
    out.push(...data.map((c) => ({ email: c.email, first_name: c.first_name, unsubscribed: c.unsubscribed })));
    if (!r.data?.has_more || !data.length) break;
    after = data[data.length - 1].id;
    await new Promise((ok) => setTimeout(ok, 150)); // límite de Resend: 10 llamadas por segundo
  }
  return out;
}

async function leerTodo(db: Db, tabla: "correo_bajas" | "campana_envios"): Promise<Set<string>> {
  const s = new Set<string>();
  for (let desde = 0; ; desde += 1000) {
    let q = db.from(tabla).select("email").range(desde, desde + 999);
    if (tabla === "campana_envios") q = q.eq("campana", CAMPANA_ID);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    for (const x of data ?? []) s.add(normalizarEmail(x.email as string));
    if (!data || data.length < 1000) break;
  }
  return s;
}

// Pacientes atendidos (o con ficha creada) en los últimos 3 meses: van primero en las tandas.
async function pacientesRecientes(db: Db): Promise<Set<string>> {
  const desde = new Date(Date.now() - 92 * 864e5).toISOString().slice(0, 10);
  const hoy = new Date().toISOString().slice(0, 10);
  const [b, f] = await Promise.all([
    db.from("bookings").select("client_email").in("status", ["confirmed", "completed", "no_show"]).gte("booking_date", desde).lte("booking_date", hoy).range(0, 4999),
    db.from("fichas_patients").select("email").gte("created_at", desde).range(0, 4999),
  ]);
  const s = new Set<string>();
  for (const x of b.data ?? []) if (x.client_email) s.add(normalizarEmail(x.client_email as string));
  for (const x of f.data ?? []) if (x.email) s.add(normalizarEmail(x.email as string));
  return s;
}

// Envía la siguiente tanda (hasta POR_DIA). Solo corre si config/campana.activa es true.
export async function enviarTandaCampana(db: Db) {
  const { data: cfg } = await db.from("go_docs").select("data").eq("path", "config").eq("id", "campana").maybeSingle();
  const c = (cfg?.data ?? {}) as { activa?: boolean; campana?: string; porDia?: number };
  if (c.activa !== true || c.campana !== CAMPANA_ID) return { skipped: "campaña no activa" };
  const key = process.env.RESEND_API_KEY;
  if (!key) return { skipped: "sin RESEND_API_KEY" };
  const resend = new Resend(key);

  const [contactos, bajas, enviados, recientes] = await Promise.all([
    contactosDelSegmento(resend),
    leerTodo(db, "correo_bajas"),
    leerTodo(db, "campana_envios"),
    pacientesRecientes(db).catch(() => new Set<string>()),
  ]);
  const vistos = new Set<string>();
  const pendientes = contactos.filter((x) => {
    const e = normalizarEmail(x.email);
    if (!e.includes("@") || x.unsubscribed || bajas.has(e) || enviados.has(e) || vistos.has(e)) return false;
    vistos.add(e);
    return true;
  });
  // Limpieza: las direcciones que no pueden llegar se registran como omitidas y no se reintentan.
  const omitir = new Map<string, string>();
  for (const x of pendientes) {
    const m = motivoInvalido(x.email);
    if (m) omitir.set(normalizarEmail(x.email), m);
  }
  const dominios = [...new Set(pendientes.filter((x) => !omitir.has(normalizarEmail(x.email))).map((x) => normalizarEmail(x.email).split("@")[1]))];
  const sinCorreo = await dominiosSinCorreo(dominios).catch(() => new Set<string>());
  for (const x of pendientes) {
    const e = normalizarEmail(x.email);
    if (!omitir.has(e) && sinCorreo.has(e.split("@")[1])) omitir.set(e, "dominio sin correo");
  }
  if (omitir.size) {
    const filas = [...omitir].map(([email, motivo]) => ({ campana: CAMPANA_ID, email, resend_id: `omitido: ${motivo}` }));
    for (let i = 0; i < filas.length; i += 500) {
      const { error } = await db.from("campana_envios").upsert(filas.slice(i, i + 500));
      if (error) return { error: error.message, enviadosHoy: 0 };
    }
    for (let i = pendientes.length - 1; i >= 0; i--) if (omitir.has(normalizarEmail(pendientes[i].email))) pendientes.splice(i, 1);
  }
  // Primero los pacientes de los últimos 3 meses; después el resto, en el orden del segmento.
  pendientes.sort((a, b) => Number(recientes.has(normalizarEmail(b.email))) - Number(recientes.has(normalizarEmail(a.email))));
  const tanda = pendientes.slice(0, Math.min(Math.max(1, c.porDia ?? POR_DIA), 1000));
  let enviadosHoy = 0;
  for (let i = 0; i < tanda.length; i += 100) {
    const lote = tanda.slice(i, i + 100);
    const r = await resend.batch.send(
      lote.map((x) => {
        const { html, text } = correoComunidad(x.first_name, x.email);
        const baja = urlBaja(x.email);
        return {
          from: FROM,
          replyTo: REPLY_TO,
          to: x.email,
          subject: ASUNTO,
          html,
          text,
          headers: { "List-Unsubscribe": `<${baja}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        };
      }),
    );
    if (r.error) return { error: r.error.message, enviadosHoy, pendientes: pendientes.length - enviadosHoy };
    const ids = (r.data?.data ?? []) as { id: string }[];
    const { error } = await db.from("campana_envios").upsert(
      lote.map((x, k) => ({ campana: CAMPANA_ID, email: normalizarEmail(x.email), resend_id: ids[k]?.id ?? null })),
    );
    if (error) return { error: error.message, enviadosHoy, pendientes: pendientes.length - enviadosHoy };
    enviadosHoy += lote.length;
    await new Promise((ok) => setTimeout(ok, 300));
  }
  return { enviadosHoy, quedan: pendientes.length - enviadosHoy, bajas: bajas.size, omitidos: omitir.size };
}
