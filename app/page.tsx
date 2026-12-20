import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { services, siteConfig } from "@/lib/site-config";
import LeadMagnet from "@/components/LeadMagnet";

export const metadata: Metadata = pageMetadata({
  title: "Vuelve a tu deporte sin dolor en Viña del Mar",
  description:
    "Osteopatía, kinesiología y posturología a tu medida en Viña del Mar. Evaluamos el origen del dolor para que vuelvas a entrenar con confianza, no solo para que dejes de sentirlo.",
  path: "/",
  absoluteTitle: true,
});

const faqs = [
  {
    q: "¿Puedo volver a entrenar si el dolor sigue apareciendo cada cierto tiempo?",
    a: "En la mayoría de los casos sí, pero primero hay que identificar por qué reaparece. Un dolor que va y viene suele indicar una compensación o una sobrecarga no resuelta, no que 'el cuerpo ya no da para más'. Por eso partimos con una evaluación biomecánica antes de armar el plan de vuelta al deporte.",
  },
  {
    q: "Dejé de doler, pero no me atrevo a volver a entrenar como antes ¿es normal?",
    a: "Sí, es una de las consultas más frecuentes que vemos. Entre 'ya no duele' y 'ya puedo entrenar como antes' hay una etapa de readaptación de carga que la rehabilitación tradicional muchas veces no cubre. Nuestro servicio de actividad física dirigida existe justo para ese puente.",
  },
  {
    q: "¿Necesito tener una lesión reciente para venir, o sirve si fue hace años?",
    a: "No es necesario que sea reciente. Vemos harto ex-deportista con una lesión antigua mal resuelta que sigue condicionando cómo se mueve hoy, aunque ya no le 'duela' todos los días.",
  },
];

export default function HomePage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50 to-white">
        {/* Halo de color detrás del video, solo decorativo. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 top-10 hidden h-[520px] w-[520px] rounded-full bg-teal-100/60 blur-3xl md:block"
        />
        <div className="relative mx-auto max-w-6xl px-4 pt-8 pb-12 md:pt-16 md:pb-20">
          <div className="grid items-center gap-8 md:grid-cols-[1.25fr_1fr] md:gap-12">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-700 ring-1 ring-teal-100 md:mb-5 md:text-sm">
                Osteopatía · Kinesiología · Posturología · Traumatología
              </p>
              <h1 className="mb-4 text-[2rem] font-bold leading-[1.1] tracking-tight text-slate-900 md:mb-5 md:text-[3.25rem]">
                Vuelve a moverte y a entrenar{" "}
                <span className="text-teal-700">con seguridad</span>.
              </h1>
              <p className="mb-4 border-l-4 border-teal-600 pl-4 text-lg font-medium text-slate-800 md:mb-5 md:text-xl">
                No se trata de no volver a sentir nada, sino de que el dolor no vuelva
                a decidir por ti.
              </p>
              <p className="mb-6 max-w-xl text-base text-slate-600 md:mb-8 md:text-lg">
                Ayudamos a deportistas, exdeportistas y a todos quienes quieran
                recuperar la confianza en su cuerpo, superar lesiones viejas y volver a
                su deporte sin que las horas de oficina les pasen factura.
              </p>
              <div className="flex flex-wrap items-center gap-3 md:gap-4">
                <Link
                  href="/reserva"
                  className="rounded-full bg-teal-700 px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-teal-700/20 transition hover:bg-teal-800 md:text-base"
                >
                  Reserva tu evaluación
                </Link>
                <Link
                  href="/evidencia-metodologia"
                  className="rounded-full border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-teal-700 hover:text-teal-700 md:text-base"
                >
                  Cómo trabajamos
                </Link>
              </div>
              <p className="mt-6 flex items-start gap-2 text-sm text-slate-500">
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                <span>
                  {siteConfig.address.street} · {siteConfig.address.city}
                </span>
              </p>
            </div>
            {/* En el celular el video va primero, para que se reconozca Sakros. */}
            <div className="order-first flex justify-center md:order-none">
              <div className="relative w-[165px] sm:w-[220px] md:w-[300px]">
                <div
                  aria-hidden
                  className="absolute -inset-3 -z-0 rotate-3 rounded-[2rem] bg-teal-700/90 md:-inset-4"
                />
                <video
                  poster="/images/sakros-hero-portada.jpg"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="relative aspect-[9/16] w-full rounded-[1.75rem] bg-slate-200 object-cover shadow-2xl ring-4 ring-white"
                >
                  {/* Versión liviana (8 MB) para celular; la original en pantallas grandes. */}
                  <source src="/images/sakros-hero-movil.mp4" type="video/mp4" media="(max-width: 767px)" />
                  <source src="/images/sakros-hero.mp4" type="video/mp4" />
                  Video de presentación de Sakros
                </video>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Credenciales */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { abbr: "OST", title: "Osteopatía", desc: "D.O. — formación internacional" },
            { abbr: "KIN", title: "Kinesiología", desc: "Rehabilitación y readaptación deportiva" },
            { abbr: "POST", title: "Posturología", desc: "Evaluación y corrección postural" },
            { abbr: "PNI", title: "PNI Clínica", desc: "Psiconeuroinmunología aplicada" },
          ].map((cred) => (
            <div
              key={cred.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 text-center flex flex-col items-center gap-3"
            >
              <div className="w-14 h-14 rounded-xl bg-teal-50 flex items-center justify-center">
                <span className="text-teal-700 text-lg font-bold">{cred.abbr}</span>
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900">{cred.title}</p>
                <p className="text-sm text-slate-500 mt-1">{cred.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Espejo de frustración */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-10 grid items-center gap-8 md:grid-cols-[1fr_340px]">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">
              Sabemos lo que es sentir que tu cuerpo ya no responde igual
            </h2>
            <p className="text-slate-600 max-w-3xl">
              Pasar horas frente a una pantalla y después querer rendir en la cancha, en el
              gimnasio o en el asfalto es la receta perfecta para la frustración. Las lesiones
              mal resueltas vuelven a aparecer y el cuerpo empieza a mandar alertas.
            </p>
          </div>
          <Image
            src="/images/dolor-espalda-escritorio.jpg"
            alt="Persona con dolor lumbar sentada frente al computador"
            width={1200}
            height={675}
            sizes="(min-width: 768px) 340px, 100vw"
            className="w-full h-auto rounded-2xl object-cover"
          />
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 p-6">
            <p className="text-2xl mb-3">😣</p>
            <h3 className="font-semibold text-slate-900 mb-2">El dolor del lunes</h3>
            <p className="text-sm text-slate-600">
              Molestias en la espalda o en las rodillas que aparecen uno o dos días después
              de jugar o correr el fin de semana.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <p className="text-2xl mb-3">🛑</p>
            <h3 className="font-semibold text-slate-900 mb-2">Miedo a lesionarte otra vez</h3>
            <p className="text-sm text-slate-600">
              Entrenas con el freno de mano puesto, porque temes que esa vieja lesión te
              vuelva a dejar fuera.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <p className="text-2xl mb-3">⏰</p>
            <h3 className="font-semibold text-slate-900 mb-2">Falta de tiempo</h3>
            <p className="text-sm text-slate-600">
              No quieres pasar meses acostado en una camilla con electrodos. Buscas un
              tratamiento activo, que te devuelva a lo tuyo.
            </p>
          </div>
        </div>
      </section>

      {/* Nuestra historia */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="text-2xl font-bold text-slate-900 mb-3">Lo sabemos porque lo vivimos</h2>
        <p className="text-slate-600 mb-10 max-w-3xl">
          Antes de tratar a otros, los dos pasamos por una lesión de rodilla que nos alejó
          de la cancha.
        </p>
        <div className="space-y-6">
          <article className="rounded-2xl border border-slate-200 overflow-hidden sm:grid sm:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr]">
            <Image
              src="/images/joaquin-voley-playa.jpg"
              alt="Joaquín Adi sacando en un partido de vóleibol playa"
              width={1000}
              height={1500}
              sizes="(min-width: 1024px) 280px, (min-width: 640px) 240px, 100vw"
              className="w-full h-auto"
            />
            <div className="p-6 sm:p-8 sm:self-center">
              <h3 className="font-semibold text-slate-900">Joaquín Adi</h3>
              <p className="text-sm text-teal-700 font-medium mb-3">Osteópata y kinesiólogo</p>
              <div className="space-y-3 text-sm text-slate-600">
                <p>
                  En 2009 se rompió el ligamento cruzado anterior y el menisco. En 2010 lo
                  operaron por una rotura en asa de balde y le retiraron el 45% del menisco
                  externo. La rehabilitación kinésica fue un éxito: recuperó fuerza y
                  movilidad, y la rodilla dejó de bloquearse. Pero el dolor seguía ahí.
                </p>
                <p>
                  La respuesta llegó con la osteopatía. Al tratar la pelvis, el tobillo y la
                  zona lumbar con técnicas manuales, y liberar el tensor de la fascia lata, el
                  dolor se fue. Luego sumó control motor de la pelvis para que no volviera:
                  no ha tenido recaídas importantes y volvió a competir en vóleibol playa.
                </p>
              </div>
            </div>
          </article>
          <article className="rounded-2xl border border-slate-200 overflow-hidden sm:grid sm:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr]">
            <Image
              src="/images/anikken-voley-playa.jpg"
              alt="Anikken Arentsen atacando en la red en un partido de vóleibol playa"
              width={1000}
              height={1250}
              sizes="(min-width: 1024px) 280px, (min-width: 640px) 240px, 100vw"
              className="w-full h-auto"
            />
            <div className="p-6 sm:p-8 sm:self-center">
              <h3 className="font-semibold text-slate-900">Anikken Arentsen</h3>
              <p className="text-sm text-teal-700 font-medium mb-3">Kinesióloga y posturóloga</p>
              <div className="space-y-3 text-sm text-slate-600">
                <p>
                  Sufrió una rotura del 90% de su ligamento cruzado anterior. Al mes de la
                  lesión su rodilla no mostraba inestabilidad, así que su traumatólogo
                  decidió no operar y optar por un tratamiento conservador.
                </p>
                <p>
                  Su rehabilitación se centró en la fuerza y el control de la cadena
                  posterior y lateral de la pelvis y la rodilla. Hoy sigue jugando vóleibol,
                  en playa y en cancha, sin sensación de inestabilidad.
                </p>
              </div>
            </div>
          </article>
        </div>
        <div className="mt-8 rounded-2xl bg-teal-50 p-6 md:flex md:items-center md:justify-between gap-6">
          <p className="text-slate-700 max-w-3xl">
            <strong className="text-slate-900">Por eso trabajamos así.</strong> Recuperar la
            fuerza no siempre basta, y el dolor a veces viene de otra parte del cuerpo. En
            Sakros miramos el cuerpo completo: osteopatía, kinesiología y control motor para
            que vuelvas a hacer lo que te gusta, sin miedo.
          </p>
          <Link
            href="/reserva"
            className="mt-4 md:mt-0 inline-block shrink-0 rounded-full bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Reserva tu evaluación
          </Link>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Cada caso es distinto: el tratamiento se decide después de evaluarte.
        </p>
      </section>

      {/* Áreas de tratamiento */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-teal-700">
              Áreas de trabajo
            </p>
            <h2 className="mb-3 text-2xl font-bold text-slate-900 md:text-3xl">
              Nuestras áreas de tratamiento
            </h2>
            <p className="text-slate-600">
              Cada área se apoya en las demás cuando el caso lo requiere. El objetivo no
              es una sesión aislada, es un plan.
            </p>
          </div>
          <Link
            href="/servicios"
            className="shrink-0 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Ver todas las áreas de trabajo →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Link
              key={service.slug}
              href={`/servicios/${service.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-teal-600 hover:shadow-lg"
            >
              {/* La imagen trae el nombre escrito; se recorta el margen vacío de abajo. */}
              <div className="aspect-[16/9] overflow-hidden bg-teal-900">
                <Image
                  src={service.image}
                  alt={service.shortName}
                  width={800}
                  height={600}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="h-full w-full object-cover object-[center_30%] transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 items-center justify-between gap-4 p-5">
                <div>
                  <h3 className="font-semibold text-slate-900 group-hover:text-teal-700">
                    {service.shortName}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{service.tagline}</p>
                </div>
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white"
                >
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Nuestro método: 3 pilares */}
      <section className="bg-slate-50 border-y border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            Nuestro método: kinesiología basada en el movimiento
          </h2>
          <p className="text-slate-600 mb-10">
            No te vamos a dejar acostado en una camilla durante 40 minutos. Nuestro
            enfoque combina la evaluación clínica con la readaptación deportiva real:
            tratamos el dolor en la primera fase, pero el objetivo final es devolverte
            a tu máximo rendimiento mediante ejercicio progresivo y guiado. Cada etapa
            se conecta con la siguiente — no son sesiones aisladas, es un proceso con
            criterios claros para avanzar. Por eso integramos terapia manual, control
            motor y carga progresiva en un mismo plan, adaptado a tu deporte, tu
            historia de lesiones y tu vida diaria.
          </p>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-teal-700 text-xl font-bold mb-4">1</div>
              <h3 className="font-semibold text-slate-900 mb-2">Evaluación manual y funcional</h3>
              <p className="text-sm text-slate-600">
                Analizamos cómo te mueves y dónde están las compensaciones que te
                causan dolor. No partimos por tratar — partimos por entender.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-teal-700 text-xl font-bold mb-4">2</div>
              <h3 className="font-semibold text-slate-900 mb-2">Modulación del dolor</h3>
              <p className="text-sm text-slate-600">
                Terapia manual avanzada (osteopatía, movilización neural,
                técnicas miofasciales) para modular la respuesta de dolor y devolverte rango de movimiento.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-teal-700 text-xl font-bold mb-4">3</div>
              <h3 className="font-semibold text-slate-900 mb-2">Control motor</h3>
              <p className="text-sm text-slate-600">
                Reentrenamos los patrones de movimiento que tu cuerpo perdió o
                compensó, para que cada gesto sea eficiente y seguro.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-teal-700 text-xl font-bold mb-4">4</div>
              <h3 className="font-semibold text-slate-900 mb-2">Cargas progresivas</h3>
              <p className="text-sm text-slate-600">
                Fortalecemos tu cuerpo con progresión controlada, simulando los gestos
                de tu deporte para que vuelvas a la actividad sin recaídas.
              </p>
            </div>
          </div>
          <div className="mt-8">
            <video
              src="/images/hrv-kettlebell.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="rounded-2xl w-full max-h-[560px] object-cover"
            />
          </div>
        </div>
      </section>

      {/* Testimonio */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">
          Lo que dicen nuestros pacientes
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-[260px] sm:max-w-none mx-auto sm:mx-0">
          {[
            {
              src: "/images/testimonio-paciente.mp4",
              nombre: "Sebastián Delgadillo",
              dg: "Condromalacia grado 4",
            },
            {
              src: "/images/testimonio-constanza-castro.mp4",
              nombre: "Constanza Castro",
              dg: "Dolor persistente + tendinopatías",
            },
            {
              src: "/images/testimonio-rodilla.mp4",
              nombre: "Cristian",
              dg: "Artrosis de rodilla + condromalacia grado 4",
            },
          ].map((t) => (
            <div key={t.src} className="sm:max-w-[260px]">
              <video
                src={t.src}
                controls
                playsInline
                preload="metadata"
                className="rounded-2xl w-full"
              >
                Testimonio de {t.nombre}
              </video>
              <div className="mt-3">
                <p className="font-semibold text-slate-900">{t.nombre}</p>
                <p className="text-sm text-slate-500">{t.dg}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Lead Magnet — guía descargable */}
      <LeadMagnet />

      {/* FAQ orientadas a búsqueda real */}
      <section className="bg-slate-50 border-y border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold text-slate-900 mb-8">Preguntas frecuentes</h2>
        <div className="space-y-8 max-w-3xl">
          {faqs.map((faq) => (
            <div key={faq.q}>
              <h3 className="font-semibold text-slate-900 mb-2">{faq.q}</h3>
              <p className="text-slate-600">{faq.a}</p>
            </div>
          ))}
        </div>
        </div>
      </section>

      {/* Dónde estamos */}
      <section className="border-t border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Dónde estamos</h2>
          <div className="grid gap-8 md:grid-cols-2 items-start">
            <div>
              <p className="text-slate-600 mb-4">
                {siteConfig.address.street}
                <br />
                {siteConfig.address.city}, {siteConfig.address.region}
              </p>
              <Link
                href="/reserva"
                className="inline-block rounded-full bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Reserva tu evaluación
              </Link>
            </div>
            <video
              src="/images/clinica-recorrido.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="rounded-2xl object-cover w-full max-h-[280px]"
            >
              Recorrido por Clínica Sakros en Viña del Mar
            </video>
          </div>
        </div>
      </section>
    </div>
  );
}
