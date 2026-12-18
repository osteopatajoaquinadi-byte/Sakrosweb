export const siteConfig = {
  name: "Sakros",
  legalName: "ADI Y ARENTSEN LIMITADA",
  url: "https://www.sakros.cl",
  title: "Sakros — Vuelve a tu deporte sin dolor | Viña del Mar",
  description:
    "Osteopatía, kinesiología y posturología a tu medida en Viña del Mar. Ayudamos a ex-deportistas y deportistas activos a volver a entrenar sin dolor, con evaluación individualizada.",
  address: {
    street: "9 Norte 555, Edificio Emporium, Of. 201",
    city: "Viña del Mar",
    region: "Región de Valparaíso",
    country: "CL",
  },
  // Horario de la clínica (según agenda de staff en Wix, sep 2026).
  openingHours: [
    { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], label: "Lunes a viernes", opens: "08:30", closes: "21:00" },
    { days: ["Saturday"], label: "Sábado", opens: "09:00", closes: "14:00" },
  ],
  phone: "+56945399692",
  whatsappNumber: "56945399692",
  email: "sakrosvina@gmail.com",
  instagram: "https://www.instagram.com/sakros_salud",
  // Botón "Escríbenos por WhatsApp" de Contacto. La reserva va a /reserva.
  bookingUrl: "https://wa.me/56945399692",
  // Enlace "Pedir reseñas" del Perfil de Empresa en Google. Mientras esté
  // vacío no se envían los correos que piden reseña.
  googleReviewUrl: "https://g.page/r/CaoA3rL1Ee9UEBM/review",
};

// Datos para pagar por transferencia (pantalla de reserva y correos).
export type TransferAccount = { holder: string; rut: string; bank: string; number: string; email?: string };

export const transferAccount: TransferAccount = {
  holder: "Anikken Arentsen",
  rut: "17.751.987-1",
  bank: "Cuenta RUT BancoEstado",
  number: "17751987",
};

// Programa de Rehabilitación Kinésica: precio y pago con tarjeta según previsión.
export const programaRehab = {
  fonasa: { label: "FONASA", price: "$190.000", priceClp: 190000, cardUrl: "https://www.tuu.cl/programafonasa" },
  isapre: { label: "ISAPRE", price: "$230.000", priceClp: 230000, cardUrl: "https://www.tuu.cl/programaisapre" },
} as const;

// Links de pago online (Mercado Pago o Tuu) por servicio de la reserva. Si un
// servicio tiene link, la reserva ofrece "Pago online" y lo muestra al final.
export const paymentLinks: Record<string, string> = {
  osteopatia: "https://mpago.la/2tDadem", // sesión unitaria de osteopatía
  posturologia: "https://mpago.la/1ZxDosu", // sesión unitaria de posturología
  "estudio-biomecanico": "https://mpago.la/26haysY", // evaluación del pie
  kinesiologia: "https://www.tuu.cl/sesionkinesiologia", // sesión unitaria de kinesiología
  "actividad-fisica-dirigida": "https://www.tuu.cl/actividadfisica", // 1 sesión
};

// Servicios que se pagan solo por transferencia, antes de la consulta: sin
// pago online ni en la clínica. La secretaria o el profesional marcan la hora
// como pagada en el panel al recibir el comprobante.
export const pagoSoloTransferencia: ReadonlySet<string> = new Set(["traumatologia"]);

// Cuenta propia de un servicio. null: aún no está; la secretaria envía los
// datos por WhatsApp. Sin entrada: se usa la cuenta de Sakros.
const cuentasPorServicio: Record<string, TransferAccount | null> = {
  traumatologia: {
    holder: "Christian Alejandro González Jofre",
    rut: "13.992.117-8",
    bank: "Chequera Electrónica, Banco Santander",
    number: "0 017 00 11754 1",
    email: "cgonzalezdoc@yahoo.es",
  },
};

// Aviso de pago de los servicios con pago previo (bono Fonasa o transferencia).
export const avisoPagoPrevio =
  "Paga con bono Fonasa o por transferencia y envía la foto del bono o el comprobante de transferencia a nuestra secretaria por WhatsApp al menos 48 horas antes de tu hora. No se recibe pago online ni en la clínica.";

// Traumatología: el médico vende bonos en dos direcciones, pero solo la de
// 13 Norte sirve para emitir el bono de la consulta en Sakros.
export const avisoBono13Norte =
  "Si pagas con bono Fonasa, cómpralo con el RUT del médico, Dr. Christian González Jofre (13.992.117-8), y elige la dirección de 13 Norte: es la única válida para emitir el bono de esta consulta. Un bono emitido en otra dirección no sirve.";

export function cuentaTransferencia(slug: string): TransferAccount | null {
  return slug in cuentasPorServicio ? cuentasPorServicio[slug] : transferAccount;
}

// Nombre de la plataforma de pago según el link, para los botones.
export function paymentProvider(url: string): string {
  return url.includes("tuu.cl") ? "Tuu" : "Mercado Pago";
}

// Programas (packs) que se ofrecen dentro de la página de cada servicio.
// Sin paymentUrl, el botón lleva a WhatsApp para coordinar la compra.
export type ServicePack = {
  name: string;
  price?: string;
  validity?: string;
  includes: string;
  paymentUrl?: string;
  // Varias formas de contratarlo (ej. Fonasa / Isapre), cada una con su link.
  options?: { label: string; href: string }[];
};

// Valor de la sesión individual (el mismo que muestra la reserva).
export const sessionPrices: Record<string, string> = {
  osteopatia: "$40.000",
  kinesiologia: "$25.000",
  posturologia: "$30.000",
  "estudio-biomecanico": "$40.000",
  "actividad-fisica-dirigida": "$12.000",
  traumatologia: "$45.000",
};

// Páginas de servicio cuyo nombre en el calendario de reservas es distinto.
const bookingSlugs: Record<string, string> = {
  "estudio-biomecanico-pie": "estudio-biomecanico",
};

export function bookingSlug(serviceSlug: string): string {
  return bookingSlugs[serviceSlug] ?? serviceSlug;
}

export const servicePacks: Record<string, ServicePack> = {
  osteopatia: {
    name: "Programa de 5 sesiones de osteopatía",
    price: "$185.000",
    validity: "Válido por 6 meses",
    includes: "5 sesiones de osteopatía estructural con asesoramiento metabólico",
    paymentUrl: "https://mpago.la/1idmHEA",
  },
  posturologia: {
    name: "Programa de 5 sesiones de posturología",
    price: "$162.000",
    validity: "Válido por 6 meses",
    includes: "5 sesiones de posturología clínica",
    paymentUrl: "https://mpago.la/1N4t6QG",
  },
  "actividad-fisica-dirigida": {
    name: "Programa de 8 sesiones de Actividad Física Dirigida",
    price: "$90.000",
    includes: "8 sesiones de actividad física dirigida",
    paymentUrl: "https://www.tuu.cl/actividadfisica8sesiones",
  },
  kinesiologia: {
    name: "Programa de Rehabilitación Kinésica",
    includes: "10 sesiones de kinesiología con evaluación y plan de ejercicios progresivo",
    options: [
      { label: "Programa FONASA", href: "https://www.tuu.cl/programafonasa" },
      { label: "Programa ISAPRE", href: "https://www.tuu.cl/programaisapre" },
    ],
  },
};

export type Service = {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  // Versión corta para Google (≤ 200 caracteres) cuando description es larga.
  metaDescription?: string;
  // Título para Google cuando conviene otro distinto de "<nombre> en Viña del Mar".
  metaTitle?: string;
  bullets: string[];
  // Contenido SEO por servicio: a quién va dirigido y preguntas frecuentes
  // (también se publican como FAQPage en JSON-LD).
  forWho: string[];
  faqs: { q: string; a: string }[];
  image: string;
  // URL(s) del sitio anterior en Wix que deben redirigir a esta página.
  legacyPaths: string[];
};

export const services: Service[] = [
  {
    slug: "osteopatia",
    metaTitle: "Osteópata y osteopatía en Viña del Mar",
    metaDescription:
      "Osteópata en Viña del Mar: evaluación y terapia manual para dolor de espalda, cuello y articulaciones, integrada con kinesiología. Reserva tu hora online en Sakros.",
    image: "/images/servicios/osteopatia.png",
    name: "Osteopatía",
    shortName: "Osteopatía",
    tagline: "Terapia manual para el dolor y la movilidad",
    description:
      "Evaluación y tratamiento manual orientado a la persona. Integramos distintos enfoques clínicos para entender por qué aparece el dolor o la restricción de movimiento.",
    bullets: [
      "Evaluación de la biomecánica articular, la movilidad visceral y la adaptabilidad del sistema nervioso central",
      "Razonamiento clínico osteopático integrado con psiconeuroinmunología clínica y terapia manual ortopédica",
      "Terapia manual osteopática enfocada en la causa, no en el síntoma",
      "Integración con kinesiología y posturología cuando es necesario",
    ],
    forWho: [
      "Tienes dolor lumbar, cervical o de espalda que vuelve cada cierto tiempo.",
      "Sientes rigidez o poca movilidad en una articulación y no sabes de dónde viene.",
      "Eres deportista o ex-deportista y el dolor te está limitando para entrenar.",
      "Ya probaste tratamientos que calman el síntoma, pero el problema reaparece.",
    ],
    faqs: [
      {
        q: "¿Qué diferencia hay entre osteopatía y kinesiología?",
        a: "La osteopatía se centra en la evaluación y el tratamiento manual de la movilidad articular y de los tejidos, buscando el origen de la restricción. La kinesiología pone el foco en la rehabilitación activa: ejercicio, control motor y progresión de carga. En Sakros las combinamos cuando tu caso lo requiere, porque la terapia manual funciona mejor acompañada de trabajo activo.",
      },
      {
        q: "¿La osteopatía tiene respaldo científico?",
        a: "La osteopatía estructural (articulaciones y tejido blando) tiene evidencia favorable para dolor lumbar y cervical, sobre todo combinada con ejercicio. Otras técnicas, como las viscerales o craneales, tienen evidencia más limitada y lo explicamos así. Puedes ver el detalle en nuestra página de Evidencia y Metodología.",
      },
      {
        q: "¿Cuántas sesiones voy a necesitar?",
        a: "Depende de lo que muestre la evaluación y de cómo respondas a las primeras sesiones. En la primera consulta te explicamos qué encontramos y te proponemos un plan con objetivos concretos, que vamos ajustando según tu evolución.",
      },
    ],
    legacyPaths: ["/service-page/osteopat%C3%ADa", "/service-page/osteopatía"],
  },
  {
    slug: "posturologia",
    image: "/images/servicios/posturologia.png",
    name: "Posturología",
    shortName: "Posturología",
    tagline: "Evaluación clínica del sistema nervioso central y sus influencias",
    metaDescription:
      "Posturología clínica en Viña del Mar: evaluamos cómo el sistema nervioso integra pies, visión y músculos, y su efecto en la postura, el desarrollo motor y el rendimiento deportivo.",
    description:
      "Evaluación clínica del sistema nervioso central y sus influencias en: postura, desempeño escolar, desarrollo en general del sistema motor y deportivo. Tomando en cuenta para lo anterior la información recibida por captor ocular, los pies, sistema músculo esquelético y la respuesta a estos del sistema nervioso central.",
    bullets: [
      "Cambios visibles en alteraciones sensoriales y posturales",
      "Mejoría en síntomas de TDAH, espectro autista y retraso del desarrollo psicomotor",
      "Implementación de planes individualizados para el rendimiento deportivo (coordinación ojo-mano, reclutamiento muscular, eficiencia en gasto energético)",
      "Análisis específico caso a caso de acuerdo a la evaluación del paciente y sus necesidades",
    ],
    forWho: [
      "Tienes un dolor recurrente que no ha respondido bien al tratamiento habitual.",
      "Notas asimetrías en tu postura o apoyo y quieres saber si influyen en tu dolor.",
      "Tienes molestias que parecen relacionadas con la pisada, la mandíbula o la visión.",
      "Eres deportista y buscas afinar el equilibrio y la estabilidad.",
    ],
    faqs: [
      {
        q: "¿Qué evalúa la posturología clínica?",
        a: "Evalúa cómo tu sistema nervioso organiza la postura a partir de distintas entradas: el apoyo del pie, la visión, la oclusión dental y la propiocepción. El objetivo es identificar si alguna de ellas está contribuyendo a tu dolor o a un desequilibrio.",
      },
      {
        q: "¿Una mala postura siempre causa dolor?",
        a: "No. No toda asimetría postural causa dolor, y no todo dolor tiene una causa postural. Por eso en Sakros evaluamos la postura como una variable más dentro del cuadro completo, no como la explicación automática de cada síntoma.",
      },
      {
        q: "¿Puede que me deriven a otro profesional?",
        a: "Sí. Si la evaluación sugiere que una entrada como la oclusión o la visión requiere estudio específico, te recomendaremos consultar con el especialista que corresponda y coordinaremos el enfoque.",
      },
    ],
    legacyPaths: [
      "/service-page/posturolog%C3%ADa-cl%C3%ADnica-1",
      "/service-page/posturología-clínica-1",
    ],
  },
  {
    slug: "traumatologia",
    image: "/images/servicios/traumatologia-medico.png",
    name: "Traumatología",
    shortName: "Traumatología",
    tagline: "Traumatólogo especialista en artroscopia en Viña del Mar. Lesiones deportivas y del día a día.",
    metaDescription:
      "Traumatología en Viña del Mar con el Dr. Christian González Jofre: diagnóstico de lesiones de huesos, articulaciones, músculos y tendones, exámenes y kinesiología coordinada.",
    description:
      "Consulta médica con el Dr. Christian González Jofre, traumatólogo, para diagnosticar lesiones y dolores de huesos, articulaciones, músculos y tendones. Si necesitas rehabilitación, la coordinamos con el equipo de kinesiología y osteopatía de Sakros.",
    bullets: [
      "Diagnóstico médico de lesiones deportivas, traumáticas y por sobreuso",
      "Solicitud e interpretación de exámenes (radiografía, ecografía, resonancia)",
      "Indicación de tratamiento, licencias y órdenes de kinesiología cuando corresponde",
      "Trabajo coordinado con kinesiología y osteopatía en el mismo centro",
    ],
    forWho: [
      "Tuviste un golpe, una torcedura o una caída y quieres saber qué tan seria es la lesión.",
      "Tienes dolor de rodilla, hombro, tobillo, cadera o columna que no mejora con el tiempo.",
      "Necesitas una evaluación médica, exámenes o una orden para empezar kinesiología.",
      "Eres deportista y quieres un diagnóstico claro antes de volver a entrenar.",
    ],
    faqs: [
      {
        q: "¿Cuánto dura la consulta?",
        a: "La consulta de traumatología dura 20 minutos. Trae tus exámenes previos (radiografías, ecografías, resonancias e informes), porque ayudan a llegar antes al diagnóstico.",
      },
      {
        q: "¿Cómo se paga la consulta?",
        a: "La consulta de traumatología tiene un valor de $45.000 y se paga antes de la atención, con bono Fonasa o por transferencia. Si pagas con bono Fonasa, cómpralo con el RUT del médico (13.992.117-8) y elige la dirección de 13 Norte: es la única válida para emitir el bono. Envía la foto del bono o el comprobante de transferencia a la secretaria por WhatsApp al menos 48 horas antes de tu hora. No se recibe pago online ni en la clínica.",
      },
      {
        q: "¿Puedo hacer la kinesiología en Sakros después de la consulta?",
        a: "Sí. Si el traumatólogo indica rehabilitación, puedes hacerla con nuestro equipo de kinesiología y osteopatía, que trabaja con la información de tu consulta.",
      },
    ],
    legacyPaths: [],
  },
  {
    slug: "kinesiologia",
    metaTitle: "Kinesiólogo y kinesiología en Viña del Mar",
    metaDescription:
      "Kinesiólogo en Viña del Mar: rehabilitación de lesiones, dolor lumbar, rodilla, hombro y kinesiología deportiva con ejercicio progresivo. Reserva tu hora online en Sakros.",
    image: "/images/servicios/kinesiologia.png",
    name: "Kinesiología",
    shortName: "Kinesiología",
    tagline: "Rehabilitación y recuperación funcional",
    description:
      "Rehabilitación de lesiones y recuperación funcional para volver a moverte con confianza. Programas progresivos de control motor adaptados a tu nivel de actividad.",
    bullets: [
      "Rehabilitación de lesiones deportivas",
      "Control motor y reeducación del movimiento",
      "Progresión adaptada a tu objetivo (volver a entrenar, no solo dejar de doler)",
      "Seguimiento de la evolución sesión a sesión",
    ],
    forWho: [
      "Te lesionaste haciendo deporte y quieres recuperarte bien, no a medias.",
      "Estás en rehabilitación después de un esguince, una tendinopatía o una cirugía.",
      "Tienes un dolor que se repite al correr, saltar o levantar peso.",
      "Quieres volver a tu nivel de actividad con un plan de carga progresivo y supervisado.",
    ],
    faqs: [
      {
        q: "¿Necesito una orden médica para atenderme?",
        a: "Para comenzar la evaluación kinesiológica no siempre es necesaria. Si tienes exámenes, informes o indicaciones de tu médico, tráelos: nos ayudan a entender mejor tu caso. Si durante la evaluación vemos algo que requiere estudio médico, te lo diremos y te derivaremos.",
      },
      {
        q: "¿Las sesiones son solo máquinas y calor?",
        a: "No. Las modalidades pasivas (como TENS o ultrasonido) tienen evidencia débil como tratamiento principal, así que no son el eje de nuestras sesiones. Trabajamos principalmente con ejercicio terapéutico, control motor y terapia manual cuando corresponde.",
      },
      {
        q: "¿Cuándo sabré que estoy listo para volver a entrenar?",
        a: "Usamos criterios objetivos, como fuerza, control del movimiento y tolerancia al gesto deportivo, en vez de guiarnos solo por la ausencia de dolor. Así la vuelta al deporte se basa en cómo está tu cuerpo y no solo en el calendario.",
      },
    ],
    legacyPaths: [
      "/service-page/kinesiolog%C3%ADa-vi%C3%B1a-del-mar",
      "/service-page/kinesiología-viña-del-mar",
    ],
  },
  {
    slug: "plantillas-ortopedicas",
    image: "/images/servicios/plantillas-ortopedicas.png",
    name: "Plantillas Ortopédicas Personalizadas",
    shortName: "Plantillas Ortopédicas",
    tagline: "Soporte biomecánico hecho a tu medida",
    description:
      "Plantillas ortopédicas personalizadas a partir de un estudio biomecánico de tu pisada, pensadas para corregir apoyos que generan dolor o limitan el rendimiento deportivo.",
    bullets: [
      "Estudio biomecánico de la pisada",
      "Fabricación a medida, no genérica",
      "Pensadas para volver a entrenar sin dolor de pie, rodilla o cadera",
      "Revisión y ajuste post-entrega",
    ],
    forWho: [
      "Tienes dolor en la planta del pie, el talón, la rodilla o la cadera al caminar o correr.",
      "Te han dicho que tienes pie plano, cavo o una pisada con alteraciones.",
      "Usas plantillas genéricas y no notas mejoría.",
      "Entrenas o corres con frecuencia y quieres cuidar tu apoyo.",
    ],
    faqs: [
      {
        q: "¿En qué se diferencian de las plantillas de farmacia?",
        a: "Las plantillas genéricas usan un molde estándar. Las nuestras se diseñan a partir de un estudio biomecánico de tu pisada y se fabrican a tu medida. La evidencia en deportistas es más favorable para diseños personalizados basados en estudio biomecánico.",
      },
      {
        q: "¿Necesito hacer primero el estudio biomecánico?",
        a: "Sí. El estudio biomecánico del pie es la base para diseñar la plantilla: analizamos tu apoyo y tus presiones plantares para decidir qué corregir y qué no.",
      },
      {
        q: "¿Las plantillas se revisan después de entregarlas?",
        a: "Sí. Hacemos una revisión posterior a la entrega para ver cómo te adaptas y ajustarlas si es necesario.",
      },
    ],
    legacyPaths: ["/service-page/motion-balance", "/laboratorio-plantillas"],
  },
  {
    slug: "estudio-biomecanico-pie",
    metaDescription:
      "Estudio biomecánico del pie en Viña del Mar: análisis de pisada con plataforma de presiones para detectar sobrecargas y diseñar plantillas a medida si las necesitas.",
    image: "/images/servicios/estudio-biomecanico-pie.png",
    name: "Estudio Biomecánico del Pie",
    shortName: "Estudio Biomecánico del Pie",
    tagline: "Análisis de la pisada",
    description:
      "Análisis detallado de tu pisada y apoyo para identificar patrones que generan sobrecarga, dolor o riesgo de lesión al volver a entrenar.",
    bullets: [
      "Análisis de pisada y apoyo plantar",
      "Detección de sobrecargas y compensaciones",
      "Base para la fabricación de plantillas a medida",
    ],
    forWho: [
      "Tienes dolor de pie, rodilla, cadera o espalda que empeora al caminar o correr.",
      "Te lesionas con frecuencia y quieres descartar un problema de apoyo.",
      "Estás pensando en usar plantillas y quieres una base objetiva para diseñarlas.",
      "Vas a volver a entrenar y quieres conocer cómo pisas antes de aumentar la carga.",
    ],
    faqs: [
      {
        q: "¿Qué incluye el estudio biomecánico?",
        a: "Analizamos tu pisada y tu apoyo plantar con plataforma de presiones y escáner para identificar sobrecargas y compensaciones.",
      },
      {
        q: "¿Qué debo llevar al estudio?",
        a: "Ropa cómoda que permita ver piernas y pies, y el calzado que usas habitualmente para entrenar o caminar. Si tienes plantillas o exámenes previos, tráelos también.",
      },
      {
        q: "¿El estudio siempre termina en plantillas?",
        a: "No. El estudio sirve para entender tu apoyo; si no hay indicación de plantillas, te lo diremos. En otros casos, los hallazgos orientan el tratamiento kinésico u osteopático.",
      },
    ],
    legacyPaths: [],
  },
  {
    slug: "actividad-fisica-dirigida",
    metaDescription:
      "Actividad física dirigida en Viña del Mar: sesiones guiadas por un profesional para pasar de la rehabilitación a entrenar de nuevo, también para adultos mayores.",
    image: "/images/servicios/actividad-fisica-dirigida.png",
    name: "Actividad Física Dirigida",
    shortName: "Actividad Física Dirigida",
    tagline: "Movimiento terapéutico guiado",
    description:
      "Sesiones de movimiento guiado para la etapa entre 'ya no me duele' y 'ya puedo entrenar como antes' — el puente que la rehabilitación tradicional suele dejar sin cubrir.",
    bullets: [
      "Puente entre rehabilitación y vuelta al deporte",
      "Progresión de carga y exigencia supervisada",
      "Trabajo individual o en grupos pequeños",
    ],
    forWho: [
      "Ya terminaste la rehabilitación pero aún no te sientes seguro para entrenar solo.",
      "Quieres retomar la actividad física después de un tiempo largo sin moverte.",
      "Eres adulto mayor y buscas mantener fuerza, equilibrio y autonomía.",
      "Prefieres entrenar con supervisión profesional y una progresión planificada.",
    ],
    faqs: [
      {
        q: "¿En qué se diferencia de ir al gimnasio?",
        a: "Las sesiones las guía un profesional que conoce tu historia clínica y ajusta la carga según cómo respondes. El objetivo no es solo entrenar, sino hacer el puente entre la rehabilitación y tu actividad habitual con una progresión controlada.",
      },
      {
        q: "¿Las sesiones son individuales o grupales?",
        a: "Trabajamos de forma individual o en grupos pequeños, según tu objetivo y tu etapa de recuperación.",
      },
      {
        q: "¿Sirve para adultos mayores?",
        a: "Sí. Tenemos sesiones orientadas a adultos mayores, enfocadas en fuerza, equilibrio y movilidad para mantener la autonomía en el día a día.",
      },
    ],
    legacyPaths: ["/booking-calendar/actividad-f%C3%ADsica-dirigida"],
  },
];
