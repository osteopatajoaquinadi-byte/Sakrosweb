"use client";

import { useEffect, useRef, useState } from "react";
import { edadDesde, fechaAIso, formatearRut, mascaraFecha, rutValido } from "@/lib/rut-fecha";

// Recuadro que aparece arriba de la ficha cuando faltan datos básicos:
// muestra solo los campos vacíos, ya listos para escribir, y los guarda con
// un solo botón. Lo que el paciente dejó al reservar (RUT, teléfono, correo)
// llega prellenado.

export type DatosBasicos = {
  rut: string | null;
  date_of_birth: string | null;
  reason: string | null;
  phone: string | null;
  email: string | null;
};

export type Prefill = { rut?: string | null; phone?: string | null; email?: string | null };

type Campo = "rut" | "date_of_birth" | "reason" | "phone" | "email";

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none";

export default function CompletarDatos({
  patientId,
  datos,
  prefill,
  clinico,
  onSaved,
}: {
  patientId: string;
  datos: DatosBasicos;
  prefill?: Prefill;
  clinico: boolean;
  onSaved: () => void;
}) {
  // Campos que faltan; el motivo solo para quien tiene acceso clínico.
  const faltan: Campo[] = (["rut", "date_of_birth", "reason", "phone", "email"] as Campo[]).filter(
    (c) => !datos[c] && (c !== "reason" || clinico)
  );

  const [form, setForm] = useState(() => ({
    rut: prefill?.rut ? formatearRut(prefill.rut) : "",
    date_of_birth: "",
    reason: "",
    phone: prefill?.phone ?? "",
    email: prefill?.email ?? "",
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement | null>(null);

  // El cursor parte en el primer campo vacío.
  useEffect(() => {
    const campos = Array.from(formRef.current?.querySelectorAll<HTMLInputElement>("input, textarea") ?? []);
    (campos.find((c) => !c.value) ?? campos[0])?.focus({ preventScroll: true });
  }, []);

  if (faltan.length === 0) return null;

  const rutMal = form.rut.length > 0 && !rutValido(form.rut);
  const fechaIso = fechaAIso(form.date_of_birth);
  const fechaMal = form.date_of_birth.length === 10 && !fechaIso;
  const edad = edadDesde(fechaIso);
  const algo = faltan.some((c) => form[c].trim() !== "");

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (rutMal) return setError("Revisa el RUT: el dígito verificador no calza.");
    if (form.date_of_birth && !fechaIso) return setError("Escribe la fecha de nacimiento como dd/mm/aaaa.");
    const cambios: Record<string, string> = {};
    for (const c of faltan) {
      const v = c === "date_of_birth" ? fechaIso ?? "" : form[c].trim();
      if (v) cambios[c] = v;
    }
    if (Object.keys(cambios).length === 0) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/fichas/patients/${patientId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cambios),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "No se pudo guardar.");
      } else {
        onSaved();
      }
    } catch {
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={guardar} className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
      <p className="text-sm font-semibold text-amber-900">Completa los datos del paciente</p>
      <p className="mb-4 text-xs text-amber-800">Solo aparecen los que faltan. Puedes dejar alguno vacío.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {faltan.includes("rut") && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">RUT</label>
            <input
              inputMode="text"
              autoComplete="off"
              value={form.rut}
              onChange={(e) => setForm({ ...form, rut: formatearRut(e.target.value) })}
              placeholder="12.345.678-9"
              className={`${inputCls} ${rutMal ? "border-red-400" : ""}`}
            />
            {rutMal && form.rut.length >= 9 && (
              <p className="mt-1 text-xs text-red-600">El dígito verificador no calza.</p>
            )}
          </div>
        )}
        {faltan.includes("date_of_birth") && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Fecha de nacimiento {edad !== null && <span className="font-normal text-slate-500">· {edad} años</span>}
            </label>
            <input
              inputMode="numeric"
              autoComplete="off"
              value={form.date_of_birth}
              onChange={(e) => setForm({ ...form, date_of_birth: mascaraFecha(e.target.value) })}
              placeholder="dd/mm/aaaa"
              className={`${inputCls} ${fechaMal ? "border-red-400" : ""}`}
            />
            {fechaMal && <p className="mt-1 text-xs text-red-600">Esa fecha no existe.</p>}
          </div>
        )}
        {faltan.includes("phone") && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Teléfono</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+56 9 1234 5678"
              className={inputCls}
            />
          </div>
        )}
        {faltan.includes("email") && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Correo</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="correo@ejemplo.com"
              className={inputCls}
            />
          </div>
        )}
        {faltan.includes("reason") && (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Motivo de consulta</label>
            <textarea
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              rows={2}
              placeholder="Qué le pasa y desde cuándo"
              className={inputCls}
            />
          </div>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={saving || !algo}
        className="mt-4 rounded-full bg-teal-700 px-6 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
      >
        {saving ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
}
