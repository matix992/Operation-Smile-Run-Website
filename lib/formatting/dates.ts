/** Calendar dates are formatted as wall dates (no timezone shift). */
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export function formatEventDate(iso: string, opts: { weekday?: boolean } = {}): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const base = `${d} de ${MONTHS[m - 1]} de ${y}`;
  if (!opts.weekday) return base;
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${wd} ${base}`;
}

/** "07:07:04" -> "07:07" (local America/La_Paz wall time; never converted). */
export function formatClock(hms: string | null, withSeconds = false): string | null {
  if (!hms) return null;
  const [h, m, s] = hms.split(":");
  return withSeconds ? `${h}:${m}:${s}` : `${h}:${m}`;
}
