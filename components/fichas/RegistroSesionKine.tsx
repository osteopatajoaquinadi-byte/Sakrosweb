"use client";

import { SEG_POR_MUSCULO, type KinePlan } from "./constants";
import { minutosEspecifico, minutosTejido, sesionDe } from "./PlanSesion";

/*
 * Registro de una sesión de kinesiología. La evaluación y el plan viven en
 * «Plan kinésico»; aquí se trae el plan de 4 bloques y se anota lo que se hizo.
 * Se guarda en clinical_data con `_form: "kine_sesion_v1"`, con una copia del
 * plan de ese día para que el historial no cambie si después se edita el plan.
 */

export const KINE_SESION_ID = "kine_sesion_v1";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Data = Record<string, any>;

const BLOQUES = [
  { k: "tejido", n: 1, titulo: "Preparación de tejido blando" },
  { k: "movilidad", n: 2, titulo: "Movilidad de patrones restrictivos" },
  { k: "pilar", n: 3, titulo: "Activación del pilar" },
  { k: "especifico", n: 4, titulo: "Objetivo específico" },
] as const;

/** Copia del plan de cada bloque, como texto. */
export function planDelDia(kp: KinePlan) {
  const s = sesionDe(kp);
  const objetivo = kp.objectives.find((o) => o.id === s.especifico.obj)?.text?.trim() ?? "";
  return {
    objetivo,
    min: { tejido: minutosTejido(s), movilidad: s.movilidad.min || 0, pilar: s.pilar.min || 0, especifico: minutosEspecifico(s) },
    tejido: s.musculos.length ? `${SEG_POR_MUSCULO} s por grupo: ${s.musculos.join(", ")}` : "",
    movilidad: s.movilidad.desc.trim(),
    pilar: s.pilar.desc.trim(),
    especifico: s.especifico.desc.trim(),
  };
}

const area =
  "w-full min-h-[64px] resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none";

/** Lo registrado en una sesión, de solo lectura (historial). */
export function KineSesionResumen({ data }: { data: Data }) {
  const plan: Data = data.plan ?? {};
  const filas = BLOQUES.map((b) => ({
    ...b,
    plan: String(plan[b.k] ?? ""),
    nota: String(data.notas?.[b.k] ?? "").trim(),
    hecho: data.hecho?.[b.k] !== false,
  })).filter((f) => f.plan || f.nota);
  if (!filas.length && !String(data.evolucion ?? "").trim()) return null;
  return (
    <div className="mt-2 space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm">
      {data.numero ? <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Kinesiología · sesión {data.numero}</p> : null}
      {plan.objetivo && (
        <p>
          <span className="font-medium text-slate-700">Objetivo:</span> <span className="text-slate-600">{plan.objetivo}</span>
        </p>
      )}
      {data.evolucion && (
        <p>
          <span className="font-medium text-slate-700">Evolución:</span> <span className="whitespace-pre-wrap text-slate-600">{data.evolucion}</span>
        </p>
      )}
      {filas.map((f) => (
        <div key={f.k}>
          <p className="font-medium text-slate-700">
            {f.n}. {f.titulo}
            {!f.hecho && <span className="ml-2 rounded bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">no se hizo</span>}
          </p>
          {f.plan && <p className="whitespace-pre-wrap text-xs text-slate-500">{f.plan}</p>}
          {f.nota && <p className="whitespace-pre-wrap text-slate-600">{f.nota}</p>}
        </div>
      ))}
    </div>
  );
}

export default function RegistroSesionKine({
  kp,
  numero,
  value,
  onChange,
  onIrAlPlan,
}: {
  kp: KinePlan;
  numero: number;
  value: Data;
  onChange: (d: Data) => void;
  onIrAlPlan: () => void;
}) {
  const plan = planDelDia(kp);
  const d: Data = { ...value, _form: KINE_SESION_ID, numero, plan };
  const hayPlan = BLOQUES.some((b) => plan[b.k]);
  const hecho = (k: string) => d.hecho?.[k] !== false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-teal-900">Kinesiología · sesión {numero}</p>
          <p className="text-xs text-slate-500">La evaluación y el plan se hacen en «Plan kinésico». Aquí se registra lo de hoy.</p>
        </div>
        <button type="button" onClick={onIrAlPlan} className="text-xs font-semibold text-teal-700 underline hover:text-teal-900">
          Ir a Plan kinésico
        </button>
      </div>

      {!hayPlan && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Este paciente aún no tiene el plan de 4 bloques. Complétalo en «Plan kinésico» (evaluación y pestaña Plan) o escribe abajo lo que se hizo.
        </p>
      )}

      {plan.objetivo && (
        <p className="rounded-lg border border-teal-100 bg-white px-3 py-2 text-sm">
          <span className="font-semibold text-teal-900">Objetivo específico:</span> {plan.objetivo}
        </p>
      )}

      <label className="block">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Cómo llegó / evolución</span>
        <textarea
          className={area}
          value={d.evolucion ?? ""}
          onChange={(e) => onChange({ ...d, evolucion: e.target.value })}
          placeholder="Dolor, cambios desde la última sesión, cómo respondió al plan..."
        />
      </label>

      {BLOQUES.map((b) => (
        <section key={b.k} className={`rounded-xl border bg-white p-3 ${hecho(b.k) ? "border-slate-200" : "border-amber-200 bg-amber-50/40"}`}>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-800">
              {b.n}. {b.titulo} <span className="font-normal text-slate-400">· {plan.min[b.k]} min</span>
            </p>
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={hecho(b.k)}
                onChange={(e) => onChange({ ...d, hecho: { ...(d.hecho ?? {}), [b.k]: e.target.checked } })}
                className="size-4 accent-teal-700"
              />
              Realizado
            </label>
          </div>
          {plan[b.k] ? (
            <p className="mb-2 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{plan[b.k]}</p>
          ) : (
            <p className="mb-2 text-xs text-slate-400">Sin plan para este bloque.</p>
          )}
          <textarea
            className={area}
            value={d.notas?.[b.k] ?? ""}
            onChange={(e) => onChange({ ...d, notas: { ...(d.notas ?? {}), [b.k]: e.target.value } })}
            placeholder="Ajustes de hoy: cargas, series, cambios de ejercicio..."
          />
        </section>
      ))}
    </div>
  );
}
