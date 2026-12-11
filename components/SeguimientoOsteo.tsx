"use client";

import { OsteoResumen } from "./EvalOsteopatia";

/*
 * Sesiones de osteopatía desde la 2.ª: en vez de repetir la ficha completa,
 * se muestra el resumen de la evaluación inicial y de las sesiones anteriores,
 * más campos abiertos para esta sesión. Se guarda en clinical_data con
 * `_form: "osteopatia_seguimiento_v1"` y el número de sesión.
 */

export const SEGUIMIENTO_OSTEO_ID = "osteopatia_seguimiento_v1";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Data = Record<string, any>;

export const CAMPOS_SEGUIMIENTO = [
  { key: "evolucion", label: "Evolución desde la sesión anterior", placeholder: "Cómo llegó, cambios en el dolor, el sueño, la actividad..." },
  { key: "reevaluacion", label: "Reevaluación de hoy", placeholder: "Hallazgos, test que cambiaron, disfunciones encontradas..." },
  { key: "tratamiento", label: "Tratamiento realizado", placeholder: "Técnicas y zonas tratadas..." },
  { key: "indicaciones", label: "Indicaciones y plan", placeholder: "Ejercicios, hábitos, próxima sesión..." },
] as const;

export type SesionOsteo = { fecha: string; numero: number; data: Data };

const fmtFecha = (f: string) =>
  new Date(f.length === 10 ? `${f}T12:00:00` : f).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" });

const area =
  "w-full min-h-[84px] resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none";

/** Lo escrito en una sesión de seguimiento, de solo lectura. */
export function SeguimientoResumen({ data }: { data: Data }) {
  const llenos = CAMPOS_SEGUIMIENTO.filter((c) => String(data?.[c.key] ?? "").trim());
  if (!llenos.length) return null;
  return (
    <div className="mt-2 space-y-1.5 rounded-lg bg-slate-50 p-3">
      {data.numero ? <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Seguimiento · sesión {data.numero}</p> : null}
      {llenos.map((c) => (
        <p key={c.key} className="text-sm">
          <span className="font-medium text-slate-700">{c.label}:</span>{" "}
          <span className="whitespace-pre-wrap text-slate-600">{String(data[c.key])}</span>
        </p>
      ))}
    </div>
  );
}

export default function SeguimientoOsteo({
  base,
  previos,
  numero,
  value,
  onChange,
  onUsarCompleta,
}: {
  /** La evaluación completa más reciente. */
  base: SesionOsteo;
  /** Sesiones de seguimiento posteriores a la evaluación, de la más antigua a la más reciente. */
  previos: SesionOsteo[];
  /** Número de esta sesión de osteopatía. */
  numero: number;
  value: Data;
  onChange: (d: Data) => void;
  onUsarCompleta: () => void;
}) {
  const d: Data = { ...value, _form: SEGUIMIENTO_OSTEO_ID, numero };
  const set = (k: string, v: string) => onChange({ ...d, [k]: v });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-teal-900">Osteopatía · sesión {numero}</p>
          <p className="text-xs text-slate-500">Resumen de lo anterior y campos libres para hoy.</p>
        </div>
        <button type="button" onClick={onUsarCompleta} className="text-xs font-semibold text-teal-700 underline hover:text-teal-900">
          Hacer la evaluación completa de nuevo
        </button>
      </div>

      {/* Historial */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h4 className="mb-2 border-b border-slate-100 pb-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
          Evaluación inicial · sesión {base.numero} · {fmtFecha(base.fecha)}
        </h4>
        <OsteoResumen data={base.data} abiertoInicial />
        {previos.length > 0 && (
          <div className="mt-4 space-y-3">
            {previos.map((p) => (
              <div key={`${p.fecha}-${p.numero}`}>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  Sesión {p.numero} · {fmtFecha(p.fecha)}
                </p>
                <SeguimientoResumen data={{ ...p.data, numero: undefined }} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sesión de hoy */}
      <section className="rounded-xl border border-teal-200 bg-white p-4">
        <h4 className="mb-3 border-b border-slate-100 pb-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
          Sesión {numero} · hoy
        </h4>
        <div className="space-y-3">
          {CAMPOS_SEGUIMIENTO.map((c) => (
            <label key={c.key} className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{c.label}</span>
              <textarea className={area} value={d[c.key] ?? ""} onChange={(e) => set(c.key, e.target.value)} placeholder={c.placeholder} />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
