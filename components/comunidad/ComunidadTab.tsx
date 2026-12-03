"use client";

import { useCallback, useEffect, useState } from "react";

type Miembro = {
  email: string;
  estado: string | null;
  hasta: string | null;
  activo: boolean;
  cobros: number;
  rest: string;
  consultas: number;
  desde: string;
};
type Reserva = {
  id: string;
  client_name: string;
  client_email: string;
  booking_date: string;
  start_time: string;
  precio_clp: number | null;
  status: string;
  servicio: string;
};
type Charla = { fecha: string; titulo: string; url: string };
type Datos = {
  miembros: Miembro[];
  resumen: { activos: number; renuevan: number; ingresoMensual: number; restPermanente: number; reservasMes: number };
  reservas: Reserva[];
  charlas: Charla[];
  consultasMes: number;
};

const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none";
const clp = (n: number) => "$" + n.toLocaleString("es-CL");
const dia = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Santiago" }) : "—";
const diaFecha = (f: string) => (f ? new Date(f + "T12:00:00").toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" }) : "");

const REST: Record<string, string> = {
  ninguno: "Aún no",
  temporal: "Mientras sea miembro",
  permanente: "Para siempre",
  previo: "Ya lo tenía",
};

function estadoMiembro(m: Miembro): { txt: string; cls: string } {
  if (m.activo && m.estado === "authorized") return { txt: "Activo", cls: "bg-emerald-50 text-emerald-800" };
  if (m.activo) return { txt: "Activo, no renueva", cls: "bg-amber-50 text-amber-800" };
  if (m.estado === "pending") return { txt: "Pago sin terminar", cls: "bg-slate-100 text-slate-600" };
  return { txt: "Terminó", cls: "bg-slate-100 text-slate-600" };
}

// Comunidad Sakros (solo administradores): miembros, reservas con precio de miembro y charlas.
export default function ComunidadTab() {
  const [d, setD] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [charlas, setCharlas] = useState<Charla[]>([]);
  const [msg, setMsg] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [filtro, setFiltro] = useState<"activos" | "todos">("activos");

  const cargar = useCallback(async () => {
    try {
      const r = await fetch("/api/equipo/comunidad");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo cargar.");
      setD(j);
      setCharlas(j.charlas);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde la API
    void cargar();
  }, [cargar]);

  async function guardarCharlas() {
    setGuardando(true);
    setMsg("");
    try {
      const r = await fetch("/api/equipo/comunidad", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ charlas }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo guardar.");
      setCharlas(j.charlas);
      setMsg(`Charlas guardadas (${j.charlas.length}). Los miembros ya las ven en su cuenta.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo guardar.");
    }
    setGuardando(false);
  }

  async function avisar(c: Charla) {
    if (!confirm(`¿Enviar un correo a los ${d?.resumen.activos ?? 0} miembros activos avisando la charla «${c.titulo}»?`)) return;
    setMsg("Enviando…");
    try {
      const r = await fetch("/api/equipo/comunidad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titulo: c.titulo }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo enviar.");
      setMsg(`Aviso enviado a ${j.enviados} miembros.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo enviar.");
    }
  }

  const cambiar = (i: number, k: keyof Charla, v: string) =>
    setCharlas((l) => l.map((c, j) => (j === i ? { ...c, [k]: v } : c)));

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!d) return <p className="text-slate-500">Cargando…</p>;

  const lista = filtro === "activos" ? d.miembros.filter((m) => m.activo) : d.miembros;

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Miembros activos", String(d.resumen.activos)],
          ["Ingreso mensual (renuevan)", clp(d.resumen.ingresoMensual)],
          ["Reservas de miembros este mes", String(d.resumen.reservasMes)],
          ["Método REST para siempre", String(d.resumen.restPermanente)],
        ].map(([t, v]) => (
          <div key={t} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{v}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Miembros</h2>
          <div className="flex gap-2 text-sm">
            {(["activos", "todos"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFiltro(f)}
                className={`rounded-full px-3 py-1 ${filtro === f ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700"}`}
              >
                {f === "activos" ? "Activos" : "Todos"}
              </button>
            ))}
          </div>
        </div>
        {lista.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía no hay miembros{filtro === "activos" ? " activos" : ""}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Correo</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 pr-3">Hasta</th>
                  <th className="py-2 pr-3">Meses pagados</th>
                  <th className="py-2 pr-3">Método REST</th>
                  <th className="py-2 pr-3">WhatsApp (mes)</th>
                  <th className="py-2">Desde</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((m) => {
                  const e = estadoMiembro(m);
                  return (
                    <tr key={m.email} className="border-t border-slate-100">
                      <td className="py-2 pr-3 font-medium text-slate-900">{m.email}</td>
                      <td className="py-2 pr-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${e.cls}`}>{e.txt}</span>
                      </td>
                      <td className="py-2 pr-3">{dia(m.hasta)}</td>
                      <td className="py-2 pr-3">{m.cobros}</td>
                      <td className="py-2 pr-3">{REST[m.rest] ?? m.rest}</td>
                      <td className="py-2 pr-3">
                        {m.consultas} de {d.consultasMes}
                      </td>
                      <td className="py-2">{dia(m.desde)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">
          En recepción: el miembro muestra su cuenta en sakros.cl/comunidad. Si reserva por WhatsApp, revisa aquí que esté
          activo antes de cobrar el precio de miembro (al mes: hasta 2 de Osteopatía, 10 de Kinesiología y 2 de Posturología). Las consultas por WhatsApp de la Comunidad llegan con el texto «Consulta N de 2 de este mes»; la columna WhatsApp muestra cuántas usó.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-bold text-slate-900">Reservas con precio de miembro (este mes y siguientes)</h2>
        {d.reservas.length === 0 ? (
          <p className="text-sm text-slate-500">No hay reservas con precio de miembro.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Paciente</th>
                  <th className="py-2 pr-3">Servicio</th>
                  <th className="py-2 pr-3">Precio</th>
                  <th className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {d.reservas.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="py-2 pr-3">
                      {diaFecha(r.booking_date)} {r.start_time.slice(0, 5)}
                    </td>
                    <td className="py-2 pr-3">
                      <span className="font-medium text-slate-900">{r.client_name}</span>
                      <span className="block text-xs text-slate-500">{r.client_email}</span>
                    </td>
                    <td className="py-2 pr-3">{r.servicio}</td>
                    <td className="py-2 pr-3">{r.precio_clp ? clp(r.precio_clp) : "—"}</td>
                    <td className="py-2">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Charlas</h2>
        <p className="mb-4 mt-1 text-sm text-slate-600">
          Una por mes. Pega el link del video cuando esté grabada (YouTube no listado, Vimeo o Drive). Los miembros activos
          las ven en su cuenta; sin link aparece como «Próximamente».
        </p>
        <div className="space-y-3">
          {charlas.map((c, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[150px_1fr_1fr_auto]">
              <input type="date" className={input} value={c.fecha} onChange={(e) => cambiar(i, "fecha", e.target.value)} aria-label="Fecha" />
              <input className={input} value={c.titulo} placeholder="Título" onChange={(e) => cambiar(i, "titulo", e.target.value)} aria-label="Título" />
              <input className={input} value={c.url} placeholder="https://… (link del video)" onChange={(e) => cambiar(i, "url", e.target.value)} aria-label="Link del video" />
              <div className="flex gap-2">
                {c.url && c.titulo && (
                  <button onClick={() => avisar(c)} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200">
                    Avisar a miembros
                  </button>
                )}
                <button
                  onClick={() => setCharlas((l) => l.filter((_, j) => j !== i))}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Quitar
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => setCharlas((l) => [...l, { fecha: "", titulo: "", url: "" }])}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Agregar charla
          </button>
          <button
            onClick={guardarCharlas}
            disabled={guardando}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {guardando ? "Guardando…" : "Guardar charlas"}
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">Guarda primero y después usa «Avisar a miembros» para mandar el correo.</p>
      </section>

      {msg && <p className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800" role="status">{msg}</p>}
    </div>
  );
}
