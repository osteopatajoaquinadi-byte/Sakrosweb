// Un horario (schedule_windows) puede tener fecha de inicio y de término.
// Sin fechas, rige siempre. Fechas en formato YYYY-MM-DD (se comparan como texto).
export type Vigencia = { valid_from?: string | null; valid_until?: string | null };

export function vigenteEn(w: Vigencia, fecha: string): boolean {
  if (w.valid_from && fecha < w.valid_from) return false;
  if (w.valid_until && fecha > w.valid_until) return false;
  return true;
}
