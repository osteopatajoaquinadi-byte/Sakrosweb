export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  date: string; // ISO
  // Marca de borrador: contenido estructural de ejemplo, pendiente de
  // revisión clínica de Juaco antes de publicar (lenguaje YMYL).
  draft: boolean;
  // Párrafos. "## Título" es un subtítulo y "[[video]]" marca dónde va el video.
  body: string[];
  video?: { src: string; poster?: string; nombre: string; detalle: string };
  referencias?: { texto: string; doi: string }[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: "dolor-persistente-y-dolor-pelvico-cronico",
    title: "Dolor persistente y dolor pélvico crónico: qué dice la evidencia sobre osteopatía, terapia manual y sistema nervioso autónomo",
    excerpt:
      "Cuando el dolor dura más de 3 meses, ya no basta con mirar el tejido. Qué dice la investigación sobre tratar en conjunto el sistema musculoesquelético, el visceral y el nervioso autónomo.",
    date: "2026-10-25",
    draft: false,
    body: [
      "Hablamos de dolor persistente (o crónico) cuando dura más de 3 meses. A esa altura el dolor ya no se explica solo por lo que pasa en el tejido: el sistema nervioso aprende a amplificar las señales y el dolor se vuelve más intenso, más extenso y más fácil de gatillar. La Asociación Internacional para el Estudio del Dolor llama a este mecanismo dolor nociplástico, y hoy existen criterios clínicos para reconocerlo (Kosek y colaboradores, 2021).",
      "Esto no significa que el dolor sea «psicológico» ni que esté en tu cabeza. Significa que el tratamiento tiene que mirar más de un sistema a la vez.",
      "## Dolor pélvico crónico: un dolor con muchas capas",
      "El dolor pélvico crónico (en la pelvis, el periné, la zona baja del abdomen o la vejiga) suele mezclar varios factores: músculos del piso pélvico y de la cadera con puntos de tensión, órganos de la pelvis más sensibles, un sistema nervioso en alerta, y el impacto en el sueño, la sexualidad y el ánimo.",
      "El panel de dolor pélvico crónico de la Asociación Europea de Urología recomienda evaluar el componente miofascial (músculos y fascia) en todas las personas con este dolor, porque es muy frecuente y suele pasarse por alto. También concluye que el enfoque multidisciplinario es el más efectivo (Abreu-Mendes y colaboradores, 2022).",
      "En un ensayo clínico multicéntrico, la terapia física miofascial de la pelvis logró una respuesta global positiva en el 57 % de los pacientes, frente al 21 % de un masaje terapéutico general (FitzGerald y colaboradores, 2009). Es decir, importa qué estructuras se tratan y con qué criterio.",
      "## Osteopatía y terapia manual",
      "En dolor lumbar crónico inespecífico, un metaanálisis encontró evidencia de calidad moderada de que el tratamiento osteopático reduce el dolor y mejora la función de forma clínicamente relevante (Franke y colaboradores, 2014). Otro metaanálisis más reciente llegó a conclusiones similares y destacó la liberación miofascial (Dal Farra y colaboradores, 2021).",
      "En el dolor lumbar y de cintura pélvica durante el embarazo y el posparto, el tratamiento osteopático también mostró beneficios en dolor y función (Franke y colaboradores, 2017).",
      "La terapia manual funciona mejor como parte de un plan, junto con ejercicio y educación, que como tratamiento aislado.",
      "## El sistema visceral",
      "La osteopatía visceral trabaja la movilidad de los órganos y sus fijaciones. Hay que decirlo con claridad: una revisión sistemática encontró que las pruebas diagnósticas viscerales tienen baja fiabilidad entre evaluadores y que todavía no hay estudios sólidos que demuestren su eficacia (Guillaud y colaboradores, 2018).",
      "Por eso en Sakros la usamos como complemento cuando hay síntomas digestivos, urinarios o pélvicos asociados, dentro de un tratamiento más amplio, y nunca como promesa por sí sola.",
      "## El sistema nervioso autónomo",
      "El sistema nervioso autónomo regula la respuesta de estrés y de recuperación. Un metaanálisis de 2026 con más de 3.600 personas mostró que quienes tienen dolor musculoesquelético crónico presentan una variabilidad de la frecuencia cardíaca (VFC) más baja, sobre todo en los indicadores vagales: el cuerpo pasa más tiempo en modo alerta (Fernández-Morales y colaboradores, 2026).",
      "Entrenar la respiración lenta con biofeedback de VFC muestra resultados prometedores para reducir el dolor, el ánimo bajo y el estrés, aunque todavía con pocos estudios y de tamaño pequeño (Fournié y colaboradores, 2021; Pellow y colaboradores, 2025). En Sakros medimos la VFC y la usamos para guiar el trabajo de respiración y la dosis de ejercicio.",
      "## Entender el dolor también es tratamiento",
      "La educación en neurociencia del dolor (explicar qué está pasando en tu sistema nervioso) reduce el miedo a moverse de forma clínicamente relevante, aunque por sí sola cambia poco la intensidad del dolor (Watson y colaboradores, 2019). Por eso la combinamos con el tratamiento manual y el ejercicio.",
      "## Por qué tratar en conjunto",
      "Ningún tratamiento aislado tiene efectos grandes en el dolor persistente. Lo que mejor funciona es combinar: terapia manual y miofascial para bajar la sensibilidad local, trabajo del piso pélvico cuando corresponde, respiración y regulación del sistema nervioso autónomo, ejercicio progresivo para recuperar la confianza en el movimiento y educación para entender lo que te pasa.",
      "[[video]]",
      "## Cuándo consultar primero con tu médico",
      "Antes de cualquier tratamiento manual, consulta con tu médico si tienes fiebre, sangrado anormal, pérdida de peso sin explicación, dolor intenso que no cede de noche, síntomas urinarios o intestinales nuevos, o pérdida de fuerza o sensibilidad. Estas señales requieren descartar otras causas.",
    ],
    video: {
      src: "/images/testimonio-maria-paz-tadres.mp4",
      poster: "/images/testimonio-maria-paz-tadres.jpg",
      nombre: "María Paz Tadres",
      detalle: "Pinzamiento de cadera y dolor persistente",
    },
    referencias: [
      { texto: "Kosek E, et al. Chronic nociplastic pain affecting the musculoskeletal system: clinical criteria and grading system. Pain. 2021;162(11):2629-2634.", doi: "10.1097/j.pain.0000000000002324" },
      { texto: "Abreu-Mendes P, et al. Myofascial pelvic pain: best orientation and clinical practice. Position of the European Association of Urology Guidelines Panel on Chronic Pelvic Pain. Eur Urol Focus. 2023;9(1):172-177.", doi: "10.1016/j.euf.2022.07.007" },
      { texto: "FitzGerald MP, et al. Randomized multicenter feasibility trial of myofascial physical therapy for the treatment of urological chronic pelvic pain syndromes. J Urol. 2009;182(2):570-580.", doi: "10.1016/j.juro.2009.04.022" },
      { texto: "Franke H, Franke JD, Fryer G. Osteopathic manipulative treatment for nonspecific low back pain: a systematic review and meta-analysis. BMC Musculoskelet Disord. 2014;15:286.", doi: "10.1186/1471-2474-15-286" },
      { texto: "Dal Farra F, et al. Effectiveness of osteopathic interventions in chronic non-specific low back pain: a systematic review and meta-analysis. Complement Ther Med. 2021;56:102616.", doi: "10.1016/j.ctim.2020.102616" },
      { texto: "Franke H, et al. Osteopathic manipulative treatment for low back and pelvic girdle pain during and after pregnancy: a systematic review and meta-analysis. J Bodyw Mov Ther. 2017;21(4):752-762.", doi: "10.1016/j.jbmt.2017.05.014" },
      { texto: "Guillaud A, et al. Reliability of diagnosis and clinical efficacy of visceral osteopathy: a systematic review. BMC Complement Altern Med. 2018;18:65.", doi: "10.1186/s12906-018-2098-8" },
      { texto: "Fernández-Morales C, et al. Which moderating factors influence autonomic imbalance in chronic musculoskeletal pain? A systematic review and multilevel meta-regression of heart rate variability. Pain. 2026;167(7):1524-1537.", doi: "10.1097/j.pain.0000000000003958" },
      { texto: "Fournié C, et al. Heart rate variability biofeedback in chronic disease management: a systematic review. Complement Ther Med. 2021;60:102750.", doi: "10.1016/j.ctim.2021.102750" },
      { texto: "Pellow K, et al. Effectiveness of non-invasive vagus nerve stimulation vs heart rate variability biofeedback interventions for chronic pain conditions: a systematic review. Scand J Pain. 2025;25(1).", doi: "10.1515/sjpain-2024-0037" },
      { texto: "Watson JA, et al. Pain neuroscience education for adults with chronic musculoskeletal pain: a mixed-methods systematic review and meta-analysis. J Pain. 2019;20(10):1140.e1-1140.e22.", doi: "10.1016/j.jpain.2019.02.011" },
    ],
  },
  {
    slug: "volver-a-entrenar-despues-de-una-lesion",
    title: "Volver a entrenar después de una lesión: la etapa que casi nadie te explica",
    excerpt:
      "Dejar de sentir dolor no es lo mismo que estar listo para entrenar como antes. Qué pasa en esa etapa intermedia, qué dice la evidencia y por qué muchas personas vuelven a lesionarse ahí.",
    date: "2026-12-17",
    draft: false,
    body: [
      "Es muy común escuchar «ya no me duele, así que ya puedo volver a entrenar normal». Es una conclusión lógica, pero incompleta: entre el momento en que deja de doler y el momento en que el cuerpo está listo para la carga de antes, hay una etapa que suele quedar sin cubrir.",
      "En esa etapa el tejido ya está más tranquilo, pero la fuerza, la confianza y la tolerancia al esfuerzo todavía no son las de antes. Si vuelves de golpe a tu volumen habitual, el riesgo de volver a lesionarte aumenta.",
      "## El dolor no es el único criterio",
      "Un consenso internacional de fisioterapia deportiva propone ver la vuelta al deporte como un proceso continuo, que avanza en paralelo con la rehabilitación, y no como una decisión que se toma de una vez al final (Ardern y colaboradores, 2016).",
      "En la práctica, esto significa ir recuperando actividad por etapas: primero moverse sin dolor, después entrenar con restricciones, luego entrenar completo y, al final, competir o rendir como antes.",
      "## Por qué esa etapa es la más riesgosa",
      "Una parte importante de las lesiones de tejido blando sin contacto se relaciona con aumentos de carga excesivos y rápidos (Gabbett, 2016). Es justo lo que pasa cuando alguien deja de sentir dolor y retoma de una vez lo que hacía antes de lesionarse.",
      "El mismo trabajo muestra la otra cara: tener buenas capacidades físicas se asocia con menos lesiones, y entrenar muy poco también puede aumentar el riesgo. El objetivo no es evitar la carga, sino subirla de forma gradual.",
      "## Lo que muestran los criterios objetivos",
      "Donde más se ha estudiado esto es en la rodilla, después de una reconstrucción de ligamento cruzado anterior. En 158 futbolistas profesionales, quienes volvieron sin cumplir seis criterios de alta (pruebas de fuerza, carrera y salto) tuvieron cuatro veces más riesgo de romper el injerto (Kyritsis y colaboradores, 2016).",
      "En otro estudio con 106 deportistas, el 38,2 % de quienes no cumplían los criterios de vuelta al deporte se volvió a lesionar, frente al 5,6 % de quienes sí los cumplían. Además, tener una fuerza de cuádriceps más pareja entre ambas piernas se asoció con menos lesiones (Grindem y colaboradores, 2016).",
      "Estos estudios son de rodilla, pero la idea se usa también en otras lesiones: decidir la vuelta con pruebas de fuerza y función, y no solo porque dejó de doler o porque pasó cierto tiempo.",
      "## Cómo progresar en esa etapa",
      "Así lo trabajamos en Sakros: subimos la carga en un orden que el cuerpo tolera mejor. Primero el volumen (cuánto haces), después la intensidad (qué tan fuerte) y al final la complejidad del gesto (velocidad, saltos, cambios de dirección, contacto).",
      "En cada paso miramos cómo responde el cuerpo al día siguiente. Una molestia leve que se va en 24 horas suele ser aceptable; un dolor que aumenta de una sesión a otra indica que hay que ajustar.",
      "## Qué evaluamos antes de dar el alta",
      "Fuerza de la zona lesionada comparada con el otro lado, control del movimiento en los gestos de tu deporte, pruebas de salto y carrera cuando corresponde, y algo que muchas veces se olvida: si te sientes con confianza para volver. El miedo a lesionarse de nuevo también cuenta.",
      "Para esta etapa tenemos la Actividad Física Dirigida, que hace de puente entre la rehabilitación y volver a entrenar por tu cuenta, con una progresión supervisada.",
      "## Cuándo consultar",
      "Si ya no te duele pero no te sientes seguro para entrenar, si cada vez que subes la carga vuelve la molestia o si ya te lesionaste más de una vez en el mismo lugar, vale la pena una evaluación antes de volver a tu ritmo habitual.",
    ],
    referencias: [
      { texto: "Ardern CL, et al. 2016 Consensus statement on return to sport from the First World Congress in Sports Physical Therapy, Bern. Br J Sports Med. 2016;50(14):853-864.", doi: "10.1136/bjsports-2016-096278" },
      { texto: "Gabbett TJ. The training-injury prevention paradox: should athletes be training smarter and harder? Br J Sports Med. 2016;50(5):273-280.", doi: "10.1136/bjsports-2015-095788" },
      { texto: "Kyritsis P, et al. Likelihood of ACL graft rupture: not meeting six clinical discharge criteria before return to sport is associated with a four times greater risk of rupture. Br J Sports Med. 2016;50(15):946-951.", doi: "10.1136/bjsports-2015-095908" },
      { texto: "Grindem H, et al. Simple decision rules can reduce reinjury risk by 84% after ACL reconstruction: the Delaware-Oslo ACL cohort study. Br J Sports Med. 2016;50(13):804-808.", doi: "10.1136/bjsports-2016-096031" },
    ],
  },
  {
    slug: "dolor-recurrente-que-va-y-viene",
    title: "Dolor que aparece y desaparece: por qué no significa que «ya se está yendo»",
    excerpt:
      "Un dolor que va y viene es muy frecuente, sobre todo en la espalda. No suele ser grave, pero tampoco conviene esperar a que se arregle solo. Qué dice la evidencia y qué ayuda a que no vuelva.",
    date: "2026-12-17",
    draft: false,
    body: [
      "«Me duele unos días, después se me pasa y al tiempo vuelve». Es una de las consultas más frecuentes, sobre todo en personas que hacen deporte o pasan muchas horas sentadas.",
      "Cuando el dolor se va, es natural pensar que el problema se resolvió. Pero que deje de doler no siempre significa que desapareció lo que lo provoca.",
      "## Que vuelva es más común de lo que parece",
      "En un estudio que siguió durante un año a 250 personas que se habían recuperado de un episodio de dolor lumbar, el 69 % volvió a tener dolor dentro de los 12 meses, y en el 40 % el dolor fue suficiente para limitar sus actividades. La mitad de las recaídas ocurrió antes de los 139 días (da Silva y colaboradores, 2019).",
      "Los factores que más se asociaron a que el dolor volviera fueron pasar más de 5 horas al día sentado, adoptar con frecuencia posturas incómodas y haber tenido más de dos episodios anteriores.",
      "La buena noticia es que una recaída no suele significar que haya un daño grave. La otra cara es que, si no cambia nada, es probable que el dolor vuelva.",
      "## Por qué el cuerpo se mueve distinto después del dolor",
      "Una teoría bastante aceptada propone que, cuando hay dolor, el sistema nervioso cambia la forma en que usamos los músculos para proteger la zona. Esa protección ayuda en el corto plazo, pero si se mantiene en el tiempo puede tener consecuencias (Hodges y Tucker, 2011).",
      "En la práctica vemos personas que, meses después de un episodio, siguen evitando ciertos movimientos o cargando más un lado que el otro, aunque ya no les duela. No siempre es la causa del dolor, pero vale la pena evaluarlo.",
      "## Lo que sí ayuda a que no vuelva",
      "Una revisión con más de 30 000 personas encontró evidencia de calidad moderada de que el ejercicio combinado con educación reduce el riesgo de un nuevo episodio de dolor lumbar en alrededor de un 45 %. La educación por sí sola no mostró efecto, y tampoco las fajas lumbares ni las plantillas (Steffens y colaboradores, 2016).",
      "Es decir, lo que más protege no es un aparato ni el reposo, sino moverse más y mejor, entendiendo qué le pasa a tu cuerpo.",
      "## Qué evaluamos cuando el dolor va y viene",
      "Así lo trabajamos en Sakros: buscamos el patrón. Qué actividades o posiciones lo gatillan, cuánto tiempo pasas sentado, cómo cambió tu carga de entrenamiento o de trabajo antes de cada episodio y cuántas veces te ha pasado.",
      "Después evaluamos cómo te mueves, cuánta fuerza y tolerancia al esfuerzo tienes, y armamos un plan de ejercicio progresivo para que tu cuerpo aguante más de lo que le exige tu día a día.",
      "## Cuándo consultar",
      "Si el dolor volvió más de dos veces, si cada episodio dura más o te limita más que el anterior, o si dejaste de hacer cosas por miedo a que vuelva, es un buen momento para una evaluación.",
      "Consulta antes con un médico si el dolor aparece con fiebre, baja de peso sin explicación, dolor intenso de noche que no cede, pérdida de fuerza en las piernas o cambios en el control de la orina o las deposiciones.",
    ],
    referencias: [
      { texto: "da Silva T, et al. Recurrence of low back pain is common: a prospective inception cohort study. J Physiother. 2019;65(3):159-165.", doi: "10.1016/j.jphys.2019.04.010" },
      { texto: "Hodges PW, Tucker K. Moving differently in pain: a new theory to explain the adaptation to pain. Pain. 2011;152(3 Suppl):S90-S98.", doi: "10.1016/j.pain.2010.10.020" },
      { texto: "Steffens D, et al. Prevention of low back pain: a systematic review and meta-analysis. JAMA Intern Med. 2016;176(2):199-208.", doi: "10.1001/jamainternmed.2015.7431" },
    ],
  },
];
