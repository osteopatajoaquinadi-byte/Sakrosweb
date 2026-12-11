"use client";

import {
  ESPECIFICO_POR_REGION,
  MOVILIDAD_POR_PATRON,
  MOVILIDAD_POR_REGION,
  OBJECTIVES,
  PILAR_POR_REGION,
  TEJIDO_TECNICA,
  OTROS_INFERIOR,
  OTROS_SUPERIOR,
  PILAR_BASE,
  SEG_POR_MUSCULO,
  SESION_MIN_TOTAL,
  SFMA_DETAIL,
  TONO_INFERIOR,
  TONO_SUPERIOR,
  blankSesion,
  musculosDeRegion,
  type KinePlan,
  type RegionTejido,
  type SesionKine,
} from "./constants";

/* Planificación de cada sesión kinésica: 4 bloques en 60 minutos.
   1. Preparación de tejido blando (90 s por grupo muscular).
   2. Movilidad de los patrones restrictivos.
   3. Activación del pilar (costillas abajo, bracing) + el objetivo específico.
   4. Objetivo específico de tratamiento. */

const PATRONES_SUPERIORES = new Set(["cervical", "upper"]);
const OBJ_SUPERIORES = new Set(["mov_hombro", "ctrl_cervical", "mov_tspine"]);
const OBJ_INFERIORES = new Set(["mov_cadera", "mov_tobillo", "fuerza_bisagra", "fuerza_lunge"]);

const disfuncional = (cls: string | null | undefined) => cls === "DN" || cls === "DP" || cls === "FP";

/** Plan guardado antes de los 4 bloques: se arma uno con el texto de los 3 bloques anteriores. */
export function sesionDe(kp: KinePlan): SesionKine {
  if (kp.sesion) return { ...blankSesion(), ...kp.sesion };
  const s = blankSesion();
  s.movilidad.desc = kp.blocks?.mobilization?.desc ?? "";
  s.pilar.desc = kp.blocks?.motorControl?.desc ?? "";
  s.especifico.desc = kp.blocks?.load?.desc ?? "";
  s.especifico.obj = kp.blocks?.load?.obj || kp.blocks?.motorControl?.obj || kp.blocks?.mobilization?.obj || "";
  return s;
}

/** Región sugerida según SFMA y objetivos marcados en la evaluación. */
export function regionSugerida(kp: KinePlan): RegionTejido {
  let sup = false;
  let inf = false;
  for (const p of SFMA_DETAIL) {
    const v = kp.sfma?.[p.key];
    const malo = disfuncional(v?.cls) || Object.values(v?.sub ?? {}).some((x) => disfuncional(x?.cls));
    if (!malo) continue;
    if (PATRONES_SUPERIORES.has(p.key)) sup = true;
    else inf = true;
  }
  for (const [id, on] of Object.entries(kp.checkedObjectives ?? {})) {
    if (!on) continue;
    if (OBJ_SUPERIORES.has(id)) sup = true;
    if (OBJ_INFERIORES.has(id)) inf = true;
  }
  if (sup && inf) return "ambos";
  if (sup) return "superior";
  if (inf) return "inferior";
  return "";
}

/** Patrones SFMA con disfunción, para el bloque de movilidad. */
export function patronesRestrictivos(kp: KinePlan): string[] {
  const out: string[] = [];
  for (const p of SFMA_DETAIL) {
    const v = kp.sfma?.[p.key];
    if (!v) continue;
    const subs = Object.entries(v.sub ?? {})
      .filter(([, x]) => disfuncional(x?.cls))
      .map(([n, x]) => `${n} (${x.cls}${x.tipo ? ` · ${x.tipo}` : ""})`);
    if (disfuncional(v.cls) || subs.length) {
      const cab = disfuncional(v.cls) ? `${p.name} (${v.cls}${v.tipo ? ` · ${v.tipo}` : ""})` : p.name;
      out.push(subs.length ? `${cab}: ${subs.join(", ")}` : cab);
    }
  }
  return out;
}

export function minutosTejido(s: SesionKine): number {
  return Math.round(((s.musculos.length * SEG_POR_MUSCULO) / 60) * 10) / 10;
}

export function minutosEspecifico(s: SesionKine): number {
  return Math.max(0, Math.round((SESION_MIN_TOTAL - minutosTejido(s) - (s.movilidad.min || 0) - (s.pilar.min || 0)) * 10) / 10);
}

const REGIONES: { v: RegionTejido; label: string }[] = [
  { v: "superior", label: "Tren superior" },
  { v: "inferior", label: "Tren inferior" },
  { v: "ambos", label: "Ambos" },
];

const REGION_TXT: Record<string, string> = { superior: "tren superior", inferior: "tren inferior", ambos: "tren superior e inferior" };

const inputCls =
  "w-full rounded-lg border border-[#CEC8BE] bg-white px-3 py-2 text-sm text-[#0B3D2E] placeholder:text-[#9C9687] focus:border-[#C8943A] focus:outline-none focus:ring-1 focus:ring-[#C8943A]/40 transition";
const textareaCls = `${inputCls} min-h-[72px] resize-y`;

type Sug = { ex: string; nota?: string };

/** Quita repetidos, dejando la primera nota. */
function unicos(items: Sug[]): Sug[] {
  const vistos = new Set<string>();
  return items.filter((i) => (vistos.has(i.ex) ? false : (vistos.add(i.ex), true)));
}

/** Ejercicios sugeridos: un clic los agrega al texto del bloque. */
function Sugerencias({ titulo, items, texto, onAdd }: { titulo: string; items: Sug[]; texto?: string; onAdd?: (ex: string) => void }) {
  if (!items.length) return null;
  return (
    <div className="mb-3">
      <p className="mb-1.5 text-xs font-semibold text-[#9C9687]">{titulo}</p>
      <div className="space-y-1">
        {unicos(items).map(({ ex, nota }) => {
          const puesto = !!texto && texto.split("\n").some((l) => l.replace(/^\s*-\s*/, "").trim() === ex);
          return (
            <div key={ex} className="flex items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5">
              <span className="text-xs font-medium text-[#0B3D2E]">
                {ex}
                {nota && <span className="ml-2 text-[10px] font-normal italic text-[#9C9687]">{nota}</span>}
              </span>
              {onAdd &&
                (puesto ? (
                  <span className="shrink-0 text-[11px] font-semibold text-emerald-700">✓ en el plan</span>
                ) : (
                  <button type="button" onClick={() => onAdd(ex)} className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#C8943A] ring-1 ring-[#C8943A]/40 hover:bg-[#C8943A] hover:text-white">
                    + Agregar
                  </button>
                ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Agrega un ejercicio como nueva línea del texto. */
const agregar = (texto: string, ex: string) => (texto.trim() ? `${texto.replace(/\s+$/, "")}\n- ${ex}` : `- ${ex}`);

const regionesDe = (r: RegionTejido): ("superior" | "inferior")[] =>
  r === "superior" ? ["superior"] : r === "inferior" ? ["inferior"] : ["superior", "inferior"];

function Bloque({
  n,
  titulo,
  min,
  children,
  minEditable,
  onMin,
}: {
  n: number;
  titulo: string;
  min: number;
  children: React.ReactNode;
  minEditable?: boolean;
  onMin?: (m: number) => void;
}) {
  return (
    <div className="rounded-xl border border-[#CEC8BE] bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-bold text-[#0B3D2E]">
          <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-[#C8943A] text-xs text-white">{n}</span>
          {titulo}
        </h3>
        {minEditable ? (
          <label className="flex shrink-0 items-center gap-1 text-xs text-[#9C9687]">
            <input
              type="number"
              min={0}
              max={SESION_MIN_TOTAL}
              value={min}
              onChange={(e) => onMin?.(Math.max(0, Number(e.target.value) || 0))}
              className="w-14 rounded-md border border-[#CEC8BE] px-2 py-1 text-right text-xs text-[#0B3D2E]"
            />
            min
          </label>
        ) : (
          <span className="shrink-0 rounded-full bg-[#FAFAF8] px-2.5 py-0.5 text-xs font-semibold text-[#0B3D2E] ring-1 ring-[#CEC8BE]">{min} min</span>
        )}
      </div>
      {children}
    </div>
  );
}

export default function PlanSesion({ kp, onChange }: { kp: KinePlan; onChange: (s: SesionKine) => void }) {
  const s = sesionDe(kp);
  const set = (patch: Partial<SesionKine>) => onChange({ ...s, ...patch });

  const sugerida = regionSugerida(kp);
  const restrictivos = patronesRestrictivos(kp);
  const minTejido = minutosTejido(s);
  const minEsp = minutosEspecifico(s);
  const total = Math.round((minTejido + (s.movilidad.min || 0) + (s.pilar.min || 0) + minEsp) * 10) / 10;
  const pasado = minTejido + (s.movilidad.min || 0) + (s.pilar.min || 0) > SESION_MIN_TOTAL;

  const objEsp = kp.objectives.find((o) => o.id === s.especifico.obj)?.text?.trim() ?? "";

  const sug = (block: "mobilization" | "motorControl" | "load") =>
    OBJECTIVES.filter((o) => o.block === block && kp.checkedObjectives?.[o.id]).flatMap((o) =>
      o.exercises.map((ex) => ({ ex, nota: o.label })),
    );

  const regiones = regionesDe(s.region || sugerida);
  const patronesMalos = SFMA_DETAIL.filter((p) => {
    const v = kp.sfma?.[p.key];
    return v && (disfuncional(v.cls) || Object.values(v.sub ?? {}).some((x) => disfuncional(x?.cls)));
  });
  const sugMovilidad: Sug[] = [
    ...patronesMalos.flatMap((p) => (MOVILIDAD_POR_PATRON[p.key] ?? []).map((ex) => ({ ex, nota: p.name }))),
    ...sug("mobilization"),
  ];
  if (!sugMovilidad.length) regiones.forEach((r) => MOVILIDAD_POR_REGION[r].forEach((ex) => sugMovilidad.push({ ex, nota: `Tren ${r}` })));
  const sugPilar: Sug[] = [
    ...PILAR_BASE.map((ex) => ({ ex, nota: "Base del pilar" })),
    ...regiones.flatMap((r) => PILAR_POR_REGION[r].map((ex) => ({ ex, nota: `Integrado · tren ${r}` }))),
    ...sug("motorControl"),
  ];
  const sugEsp: Sug[] = sug("load");
  if (!sugEsp.length) regiones.forEach((r) => ESPECIFICO_POR_REGION[r].forEach((ex) => sugEsp.push({ ex, nota: `Tren ${r}` })));

  const elegirRegion = (region: RegionTejido) =>
    set({ region, musculos: s.musculosElegidos ? s.musculos : musculosDeRegion(region) });

  const toggleMusculo = (m: string) =>
    set({
      musculosElegidos: true,
      musculos: s.musculos.includes(m) ? s.musculos.filter((x) => x !== m) : [...s.musculos, m],
    });

  const grupos: { titulo: string; lista: string[]; region: "superior" | "inferior" }[] = [];
  if (s.region === "superior" || s.region === "ambos") {
    grupos.push({ titulo: "Síndrome cruzado superior · aumento de tono", lista: TONO_SUPERIOR, region: "superior" });
    grupos.push({ titulo: "Otros del tren superior", lista: OTROS_SUPERIOR, region: "superior" });
  }
  if (s.region === "inferior" || s.region === "ambos") {
    grupos.push({ titulo: "Síndrome cruzado inferior · aumento de tono", lista: TONO_INFERIOR, region: "inferior" });
    grupos.push({ titulo: "Otros del tren inferior", lista: OTROS_INFERIOR, region: "inferior" });
  }

  return (
    <div className="space-y-3">
      {/* Resumen de tiempos */}
      <div className="rounded-xl border-[1.5px] border-[#C8943A]/30 bg-[#C8943A]/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-[#0B3D2E]">Planificación de cada sesión · {SESION_MIN_TOTAL} min</p>
            <p className="text-[11px] text-[#9C9687]">4 bloques. El bloque 4 toma el tiempo que queda.</p>
          </div>
          <span
            className={`rounded-full border px-3 py-0.5 text-[13px] font-bold ${
              pasado ? "border-red-300 bg-red-50 text-red-600" : "border-emerald-300 bg-emerald-50 text-emerald-700"
            }`}
          >
            {pasado ? `Excede ${SESION_MIN_TOTAL} min` : `${total} / ${SESION_MIN_TOTAL} min`}
          </span>
        </div>
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-gray-200">
          {[
            { m: minTejido, c: "bg-[#0B3D2E]" },
            { m: s.movilidad.min || 0, c: "bg-teal-600" },
            { m: s.pilar.min || 0, c: "bg-[#C8943A]" },
            { m: minEsp, c: "bg-amber-300" },
          ].map((b, i) => (
            <div key={i} className={b.c} style={{ width: `${Math.min(100, (b.m / SESION_MIN_TOTAL) * 100)}%` }} />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] text-[#0B3D2E]/80 sm:grid-cols-4">
          <span>1 · Tejido blando: {minTejido} min</span>
          <span>2 · Movilidad: {s.movilidad.min || 0} min</span>
          <span>3 · Pilar: {s.pilar.min || 0} min</span>
          <span>4 · Objetivo: {minEsp} min</span>
        </div>
      </div>

      {/* Bloque 1 */}
      <Bloque n={1} titulo="Preparación de tejido blando" min={minTejido}>
        <p className="mb-3 text-[11px] text-[#9C9687]">
          {SEG_POR_MUSCULO} segundos por grupo muscular, según lo que presenta el paciente en la evaluación.
        </p>
        <div className="mb-2 flex flex-wrap gap-2">
          {REGIONES.map((r) => (
            <button
              key={r.v}
              type="button"
              onClick={() => elegirRegion(r.v)}
              className={`rounded-full border-[1.5px] px-3 py-1 text-xs font-semibold transition ${
                s.region === r.v ? "border-[#C8943A] bg-[#C8943A] text-white" : "border-[#CEC8BE] bg-white text-[#0B3D2E] hover:border-[#C8943A]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        {sugerida && sugerida !== s.region && (
          <p className="mb-3 text-[11px] text-[#0B3D2E]">
            Según la evaluación (SFMA y objetivos marcados) se sugiere <b>{REGION_TXT[sugerida]}</b>.{" "}
            <button type="button" onClick={() => elegirRegion(sugerida)} className="font-semibold text-[#C8943A] underline">
              Usar
            </button>
          </p>
        )}
        {!s.region && !sugerida && (
          <p className="mb-3 text-[11px] text-[#9C9687]">Elige la región. Se marcan los músculos con aumento de tono del síndrome cruzado.</p>
        )}

        {grupos.map((g) => (
          <div key={g.titulo} className="mb-3">
            <p className="mb-1.5 text-[11px] font-semibold text-[#9C9687]">{g.titulo}</p>
            <div className="flex flex-wrap gap-1.5">
              {g.lista.map((m) => {
                const on = s.musculos.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMusculo(m)}
                    className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                      on ? "border-[#0B3D2E] bg-[#0B3D2E] font-semibold text-white" : "border-[#CEC8BE] bg-[#FAFAF8] text-[#0B3D2E]/80 hover:border-[#0B3D2E]"
                    }`}
                  >
                    {on ? "✓ " : ""}
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {s.musculos.length > 0 && (
          <div className="mb-3">
            <p className="mb-1.5 text-xs font-semibold text-[#9C9687]">Sugerido para cada grupo · {SEG_POR_MUSCULO} s</p>
            <div className="space-y-1">
              {s.musculos.map((m) => (
                <div key={m} className="flex items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5">
                  <span className="text-xs font-medium text-[#0B3D2E]">{m}</span>
                  <span className="text-[11px] text-[#0B3D2E]/70">{TEJIDO_TECNICA[m] ?? "Foam roller o pelota"}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {s.region && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9C9687]">
            <span>
              {s.musculos.length} grupo{s.musculos.length === 1 ? "" : "s"} × {SEG_POR_MUSCULO} s = {minTejido} min
              {s.musculosElegidos ? " · elegidos a mano" : " · síndrome cruzado"}
            </span>
            {s.musculosElegidos && (
              <button
                type="button"
                onClick={() => set({ musculosElegidos: false, musculos: musculosDeRegion(s.region) })}
                className="font-semibold text-[#C8943A] underline"
              >
                Volver a los del síndrome cruzado
              </button>
            )}
          </div>
        )}
      </Bloque>

      {/* Bloque 2 */}
      <Bloque n={2} titulo="Movilidad de patrones restrictivos" min={s.movilidad.min} minEditable onMin={(m) => set({ movilidad: { ...s.movilidad, min: m } })}>
        {restrictivos.length > 0 ? (
          <div className="mb-3">
            <p className="mb-1.5 text-xs font-semibold text-[#9C9687]">Patrones con disfunción en el SFMA</p>
            <ul className="space-y-1">
              {restrictivos.map((r) => (
                <li key={r} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-[#0B3D2E]">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mb-3 text-[11px] text-[#9C9687]">Marca el SFMA en la evaluación para ver aquí los patrones restrictivos.</p>
        )}
        <Sugerencias
          titulo="Ejercicios sugeridos"
          items={sugMovilidad}
          texto={s.movilidad.desc}
          onAdd={(ex) => set({ movilidad: { ...s.movilidad, desc: agregar(s.movilidad.desc, ex) } })}
        />
        <textarea
          className={textareaCls}
          value={s.movilidad.desc}
          onChange={(e) => set({ movilidad: { ...s.movilidad, desc: e.target.value } })}
          placeholder="Ejercicios de movilidad, series, repeticiones..."
        />
      </Bloque>

      {/* Bloque 3 */}
      <Bloque n={3} titulo="Activación del pilar · costillas abajo y bracing" min={s.pilar.min} minEditable onMin={(m) => set({ pilar: { ...s.pilar, min: m } })}>
        <p className="mb-3 rounded-lg border border-[#C8943A]/30 bg-[#C8943A]/5 px-3 py-2 text-[11px] text-[#0B3D2E]">
          Se mezcla con el objetivo específico:{" "}
          <b>{objEsp || "elige el objetivo en el bloque 4"}</b>
        </p>
        <Sugerencias
          titulo="Ejercicios sugeridos"
          items={sugPilar}
          texto={s.pilar.desc}
          onAdd={(ex) => set({ pilar: { ...s.pilar, desc: agregar(s.pilar.desc, ex) } })}
        />
        <textarea
          className={textareaCls}
          value={s.pilar.desc}
          onChange={(e) => set({ pilar: { ...s.pilar, desc: e.target.value } })}
          placeholder="Activación del pilar integrada con el objetivo específico..."
        />
      </Bloque>

      {/* Bloque 4 */}
      <Bloque n={4} titulo="Objetivo específico de tratamiento" min={minEsp}>
        <label className="mb-1 block text-xs font-semibold text-[#9C9687]">Objetivo clínico</label>
        <select
          className={`${inputCls} mb-3`}
          value={s.especifico.obj}
          onChange={(e) => set({ especifico: { ...s.especifico, obj: e.target.value } })}
        >
          <option value="">{kp.objectives.length ? "Elegir objetivo clínico" : "Agrega un objetivo clínico arriba"}</option>
          {kp.objectives.map((o) => (
            <option key={o.id} value={o.id}>
              {o.text || "(sin texto)"}
            </option>
          ))}
        </select>
        <Sugerencias
          titulo="Ejercicios sugeridos"
          items={sugEsp}
          texto={s.especifico.desc}
          onAdd={(ex) => set({ especifico: { ...s.especifico, desc: agregar(s.especifico.desc, ex) } })}
        />
        <textarea
          className={textareaCls}
          value={s.especifico.desc}
          onChange={(e) => set({ especifico: { ...s.especifico, desc: e.target.value } })}
          placeholder="Ejercicios del objetivo específico, cargas, progresión..."
        />
      </Bloque>
    </div>
  );
}
