import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { businessId, pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = pageMetadata({
  title: "Quiénes Somos — Equipo de osteopatía, kinesiología y traumatología",
  description:
    "Equipo de osteopatía, posturología, kinesiología y traumatología en Viña del Mar, dirigido por Joaquín Adi, kinesiólogo y osteópata D.O.",
  path: "/quienes-somos",
});

type Integrante = {
  id: string;
  nombre: string;
  cargo: string; // va en mayúsculas sobre el nombre
  profesion: string;
  resumen: string; // una línea bajo el nombre
  foto: string;
  alt: string;
  areas: string[];
  servicio: string; // slug para /reserva?servicio=
  agendarLabel: string;
  credenciales?: string[];
  bio?: string[];
};

const equipo: Integrante[] = [
  {
    id: "joaquin",
    nombre: "Joaquín Adi A.",
    cargo: "Director Sakros",
    profesion: "Osteópata y kinesiólogo",
    resumen: "D.O. · MSc PNIc · Faculty EOM Internacional",
    foto: "/images/joaquin-adi.jpg",
    alt: "Joaquín Adi — Osteópata, director de Sakros",
    areas: ["Osteopatía", "PNI clínica", "Terapia manual"],
    servicio: "osteopatia",
    agendarLabel: "Agendar osteopatía",
    credenciales: [
      "Osteópata D.O.",
      "Kinesiólogo",
      "Máster en Psiconeuroinmunología clínica (MSc PNIc)",
      "Faculty EOM Internacional",
    ],
    bio: [
      "Durante mi formación profesional como kinesiólogo, el enfoque del razonamiento clínico es buscar las mejores herramientas para evaluar y tratar al sistema musculoesquelético. Gracias a esto conocí la terapia manual ortopédica, que me brindó un pensamiento más global y mejores herramientas manuales.",
      "Al cabo de un tiempo y por una búsqueda constante para mejorar el estado de salud, llegué a la osteopatía, la cual me ha ayudado a tener un entendimiento global del cuerpo humano, desde su anatomía, biomecánica y fisiología, integrando al paciente como un ser individual, con sus propias vivencias personales, y por ende su propia representación del dolor.",
      "En este proceso, he encontrado que la evaluación es la clave y poder brindar al paciente herramientas manuales sumado a un movimiento óptimo junto con hábitos saludables para retomar el control y mantenimiento de su propia salud.",
    ],
  },
  {
    id: "anikken",
    nombre: "Anikken Arentsen A.",
    cargo: "Co-directora Sakros",
    profesion: "Posturóloga",
    resumen: "Posturología clínica · niños y adultos",
    foto: "/images/anikken-arentsen.jpg",
    alt: "Anikken Arentsen — Posturóloga, co-directora de Sakros",
    areas: ["Posturología", "Neurodesarrollo", "Kinesiología"],
    servicio: "posturologia",
    agendarLabel: "Agendar posturología",
    bio: [
      "En la búsqueda de diferentes posibilidades para entregar herramientas únicas a mis pacientes, encontré esta bella formación llamada posturología clínica, que me ha permitido ayudar a mis pacientes, tanto grandes como pequeños, a abrir sus horizontes y posibilidades, entregando un cuerpo más armónico y funcional, estando preparado para adquirir nuevas habilidades y tener mejor calidad de vida.",
      "Mi enfoque no va solamente a mejorar la calidad de la postura, sino a abarcar todos los mecanismos neurofisiológicos que tienen finalmente como resultado la postura, lo que me ha llevado a incursionar en trastornos sensoriales, déficit atencional, espectro autista, entre otros, con excelentes avances y resultados.",
    ],
  },
  {
    id: "christian",
    nombre: "Christian González J.",
    cargo: "Traumatología",
    profesion: "Traumatólogo",
    resumen: "Especialista en artroscopia y cirugía de hombro",
    foto: "/images/christian-gonzalez.jpg",
    alt: "Dr. Christian González J. — Traumatólogo de Sakros",
    areas: ["Traumatología", "Artroscopia", "Lesiones deportivas"],
    servicio: "traumatologia",
    agendarLabel: "Agendar traumatología",
    credenciales: [
      "Traumatólogo, Universidad de Valparaíso",
      "Profesor de la Universidad de Valparaíso",
      "Fellow en cirugía artroscópica y cirugía de hombro, Valencia",
      "Cirujano del equipo de cirugía articular del Hospital Naval",
      "Traumatólogo de la Mutual de Seguridad, V Región",
      "Diplomado en Salud Ocupacional",
      "Diplomado en Atención Integral del Adulto Mayor",
      "Médico de Everton (2013–2019)",
      "Médico del Hospital Carlos Van Buren (2009–2018)",
      "Socio de la SCHOT y de la AEA",
      "Director de Educación e Investigación de la Fundación Prótesis 3D",
    ],
  },
  {
    id: "camilo",
    nombre: "Camilo Zamora",
    cargo: "Kinesiología",
    profesion: "Kinesiólogo",
    resumen: "Universidad Andrés Bello · Osteopatía en formación (EOM)",
    foto: "/images/camilo-zamora.jpg",
    alt: "Camilo Zamora — Kinesiólogo de Sakros",
    areas: ["Kinesiología", "Readaptación deportiva", "Movimiento"],
    servicio: "kinesiologia",
    agendarLabel: "Agendar kinesiología",
    credenciales: [
      "Kinesiólogo, Universidad Andrés Bello",
      "Osteopatía en formación, Escuela de Osteopatía de Madrid",
    ],
    bio: [
      "Soy kinesiólogo de la Universidad Andrés Bello y me estoy formando como osteópata en la Escuela de Osteopatía de Madrid. Trabajo en el área musculoesquelética, con foco en el movimiento y en ver a la persona en su totalidad, no solo la lesión.",
      "El deporte es parte de mi vida, y eso me ayuda a entender lo que significa volver a moverse bien. Creo que no hay dos pacientes iguales, por eso cada tratamiento es personalizado. Mi objetivo es que te sientas cómodo en cada sesión y recibas la mejor atención posible.",
    ],
  },
];

const pasos = [
  {
    n: "1",
    titulo: "Evaluamos el origen",
    texto:
      "No partimos por el síntoma: revisamos biomecánica, postura, sistema nervioso, hábitos y movimiento para entender de dónde viene tu molestia.",
  },
  {
    n: "2",
    titulo: "Tu objetivo, un equipo profesional disponible para ti",
    texto:
      "Osteopatía, posturología, kinesiología y traumatología se coordinan para que tu objetivo se cumpla, según la etapa en que estés.",
  },
  {
    n: "3",
    titulo: "Vuelves a moverte",
    texto:
      "Te acompañamos hasta que puedas entrenar y hacer tu vida sin que el dolor decida por ti, con herramientas para mantenerte bien.",
  },
];

const whatsappHref = `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(
  "Hola, quiero agendar una evaluación en Sakros y no sé con quién partir."
)}`;

export default function QuienesSomosPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": equipo.map((p) => ({
      "@type": "Person",
      name: p.nombre,
      jobTitle: p.profesion,
      image: `${siteConfig.url}${p.foto}`,
      url: `${siteConfig.url}/quienes-somos#${p.id}`,
      worksFor: { "@id": businessId },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Encabezado */}
      <section className="bg-gradient-to-b from-teal-50/70 to-white">
        <div className="mx-auto max-w-6xl px-4 pt-14 pb-10 md:pt-20">
          <p className="mb-3 inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-700 ring-1 ring-teal-100">
            Quiénes somos
          </p>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight text-slate-900 md:text-5xl">
            Distintas especialidades, <span className="text-teal-700">un mismo objetivo</span>.
          </h1>
          <p className="mt-5 max-w-3xl text-lg text-slate-600">
            Somos un centro de bienestar corporal integral en Viña del Mar. Un
            osteópata, una posturóloga, un traumatólogo y un equipo kinésico
            especializado en terapia manual, control motor y movimiento trabajan
            juntos para tratar el origen de tu molestia, no solo el síntoma.
          </p>
          <nav aria-label="Equipo" className="mt-8 flex flex-wrap gap-2">
            {equipo.map((p) => (
              <a
                key={p.id}
                href={`#${p.id}`}
                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition hover:border-teal-600 hover:text-teal-700"
              >
                {p.nombre.split(" ")[0]} · {p.profesion}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Tarjetas del equipo */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-6 sm:grid-cols-2">
          {equipo.map((p) => (
            <article
              key={p.id}
              id={p.id}
              className="scroll-mt-24 flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="grid grid-cols-[120px_1fr] gap-4 p-5 sm:grid-cols-[150px_1fr] sm:p-6">
                <Image
                  src={p.foto}
                  alt={p.alt}
                  width={300}
                  height={375}
                  sizes="150px"
                  className="aspect-[4/5] w-full rounded-2xl object-cover"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                    {p.cargo}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">{p.nombre}</h2>
                  <p className="text-sm font-medium text-slate-700">{p.profesion}</p>
                  <p className="mt-1 text-xs text-slate-500">{p.resumen}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Áreas">
                    {p.areas.map((a) => (
                      <li
                        key={a}
                        className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800"
                      >
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-1 flex-col border-t border-slate-100 px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
                {p.credenciales && (
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {p.credenciales.slice(0, 4).map((c) => (
                      <li key={c} className="flex gap-2">
                        <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-teal-600" />
                        {c}
                      </li>
                    ))}
                  </ul>
                )}

                {(p.bio || (p.credenciales && p.credenciales.length > 4)) && (
                  <details className="group mt-3">
                    <summary className="cursor-pointer list-none text-sm font-semibold text-teal-700 hover:text-teal-900">
                      <span className="group-open:hidden">
                        {p.bio ? `Conoce a ${p.nombre.split(" ")[0]} ▸` : "Ver trayectoria completa ▸"}
                      </span>
                      <span className="hidden group-open:inline">Ocultar ▾</span>
                    </summary>
                    <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                      {p.credenciales && p.credenciales.length > 4 && (
                        <ul className="space-y-1.5">
                          {p.credenciales.slice(4).map((c) => (
                            <li key={c} className="flex gap-2">
                              <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-teal-600" />
                              {c}
                            </li>
                          ))}
                        </ul>
                      )}
                      {p.bio?.map((t) => <p key={t.slice(0, 24)}>{t}</p>)}
                    </div>
                  </details>
                )}

                <div className="mt-auto pt-5">
                  <Link
                    href={`/reserva?servicio=${p.servicio}`}
                    className="inline-flex w-full items-center justify-center rounded-full bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 sm:w-auto"
                  >
                    {p.agendarLabel}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Cómo trabajamos */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">Cómo trabajamos juntos</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {pasos.map((s) => (
              <div key={s.n} className="rounded-2xl border border-slate-200 bg-white p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{s.titulo}</h3>
                <p className="mt-2 text-sm text-slate-600">{s.texto}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-3xl text-slate-600">
            Sakros es para ex-deportistas y deportistas activos que quieren volver
            a entrenar sin dolor, y en general para cualquier persona que busque
            una evaluación real del origen de su molestia antes de un plan de
            tratamiento.
          </p>
        </div>
      </section>

      {/* Llamado final */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="rounded-3xl bg-teal-700 px-6 py-10 text-center text-white md:px-12">
          <h2 className="text-2xl font-bold md:text-3xl">¿No sabes con quién partir?</h2>
          <p className="mx-auto mt-3 max-w-2xl text-teal-50">
            Escríbenos y te orientamos al profesional adecuado según lo que te
            pasa, o agenda directamente tu hora.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-teal-800 transition hover:bg-teal-50"
            >
              Escríbenos por WhatsApp
            </a>
            <Link
              href="/reserva"
              className="rounded-full border border-white/70 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Reservar hora
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
