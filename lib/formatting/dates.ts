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

/**
 * Local wall time a runner crossed the finish: the recorded start ("07:07:04",
 * from the timing file) plus the official (gun) time. "07:25". Null when either
 * is missing: never guessed.
 */
export function finishClockFrom(startTimeLocal: string | null | undefined, gunTimeMs: number | null | undefined): string | null {
  if (!startTimeLocal || gunTimeMs == null || !Number.isFinite(gunTimeMs) || gunTimeMs <= 0) return null;
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(startTimeLocal);
  if (!m) return null;
  const total = Math.round(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0) + gunTimeMs / 1000);
  const hh = Math.floor(total / 3600) % 24;
  const mm = Math.floor((total % 3600) / 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
