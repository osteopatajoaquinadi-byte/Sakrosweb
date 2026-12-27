// RUT chileno y fecha de nacimiento escrita a mano (dd/mm/aaaa), para los
// formularios de la ficha del paciente.

function limpiarRut(v: string): string {
  return v.replace(/[^0-9kK]/g, "").toUpperCase();
}

// "123456785" o "12.345.678-5" → "12.345.678-5". Mientras se escribe, deja
// el último carácter como dígito verificador.
export function formatearRut(v: string): string {
  const c = limpiarRut(v).slice(0, 9);
  if (c.length < 2) return c;
  const cuerpo = c.slice(0, -1).replace(/K/g, "");
  const dv = c.slice(-1);
  return `${cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
}

export function rutValido(v: string): boolean {
  const c = limpiarRut(v);
  if (c.length < 2) return false;
  const cuerpo = c.slice(0, -1);
  const dv = c.slice(-1);
  if (!/^\d+$/.test(cuerpo)) return false;
  let suma = 0;
  let mult = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }
  const r = 11 - (suma % 11);
  const esperado = r === 11 ? "0" : r === 10 ? "K" : String(r);
  return dv === esperado;
}

// Mientras se escribe: "15031975" → "15/03/1975".
export function mascaraFecha(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

// "15/03/1975" → "1975-03-15"; null si no es una fecha real y pasada.
export function fechaAIso(v: string): string | null {
  const m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const iso = `${yyyy}-${mm}-${dd}`;
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime()) || d.getDate() !== Number(dd) || d.getMonth() + 1 !== Number(mm)) return null;
  if (Number(yyyy) < 1900 || d > new Date()) return null;
  return iso;
}

// "1975-03-15" → "15/03/1975".
export function isoAFecha(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : "";
}

export function edadDesde(iso: string | null): number | null {
  if (!iso) return null;
  const n = new Date(`${iso}T12:00:00`);
  const hoy = new Date();
  let e = hoy.getFullYear() - n.getFullYear();
  if (hoy.getMonth() < n.getMonth() || (hoy.getMonth() === n.getMonth() && hoy.getDate() < n.getDate())) e--;
  return e;
}
