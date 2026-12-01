/**
 * Time utilities. Elapsed durations are always integer milliseconds and are
 * never timezone-converted. Rounding happens only for display.
 */

export const MS_PER_DAY = 86_400_000;

export type DurationParse = { ok: true; ms: number } | { ok: false; reason: string };

/**
 * Converts an Excel serialized duration (fraction of a day) to milliseconds.
 * Values >= 1 day are rejected as they cannot be race durations here.
 */
export function excelDurationToMs(value: number): DurationParse {
  if (!Number.isFinite(value)) return { ok: false, reason: "no es un número" };
  if (value <= 0) return { ok: false, reason: "duración cero o negativa" };
  if (value >= 1) return { ok: false, reason: "duración de 24 h o más (¿fecha/hora en lugar de duración?)" };
  return { ok: true, ms: Math.round(value * MS_PER_DAY) };
}

/**
 * Parses textual durations: "MM:SS", "H:MM:SS", with optional fraction ".s", ",s".
 * Two-part values are read as MM:SS (race durations), never HH:MM.
 */
export function parseDurationString(input: string): DurationParse {
  const s = input.trim().replace(",", ".");
  if (!s) return { ok: false, reason: "vacío" };
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\.(\d{1,3}))?$/.exec(s);
  if (!m) return { ok: false, reason: `formato de tiempo no reconocido: "${input}"` };
  const [, a, b, c, frac] = m;
  let h = 0;
  let mi: number;
  let se: number;
  if (c !== undefined) {
    h = Number(a);
    mi = Number(b);
    se = Number(c);
  } else {
    mi = Number(a);
    se = Number(b);
  }
  if (mi > 59 && c !== undefined) return { ok: false, reason: "minutos fuera de rango" };
  if (se > 59) return { ok: false, reason: "segundos fuera de rango" };
  const fracMs = frac ? Math.round(Number(`0.${frac}`) * 1000) : 0;
  const ms = ((h * 60 + mi) * 60 + se) * 1000 + fracMs;
  if (ms <= 0) return { ok: false, reason: "duración cero o negativa" };
  return { ok: true, ms };
}

/** Parses an Excel time-of-day fraction to "HH:MM:SS" (no timezone math: it is local wall time). */
export function excelTimeOfDay(value: number): string | null {
  if (!Number.isFinite(value) || value < 0 || value >= 1) return null;
  const total = Math.round(value * 86400);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

function pad(n: number, len = 2) {
  return String(n).padStart(len, "0");
}

/**
 * Formats a duration. Default rounds to the nearest whole second, which is how
 * the source spreadsheet (mm:ss cell format) displays times.
 */
export function formatDuration(ms: number | null | undefined, opts: { decimals?: 0 | 1 | 2 | 3 } = {}): string {
  if (ms == null || !Number.isFinite(ms)) return "—";
  const decimals = opts.decimals ?? 0;
  const unit = 10 ** (3 - decimals);
  const rounded = Math.round(ms / unit) * unit;
  const totalSeconds = Math.floor(rounded / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const fraction = decimals > 0 ? "," + pad(Math.round((rounded % 1000) / unit), decimals) : "";
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}${fraction}` : `${m}:${pad(s)}${fraction}`;
}

/** Machine-readable ISO 8601 duration for <time datetime>. */
export function isoDuration(ms: number | null | undefined): string | undefined {
  if (ms == null) return undefined;
  const s = Math.round(ms / 1000);
  return `PT${Math.floor(s / 3600)}H${Math.floor((s % 3600) / 60)}M${s % 60}S`;
}

export function paceSecondsPerKm(timeMs: number | null | undefined, distanceMeters: number): number | null {
  if (timeMs == null || timeMs <= 0 || distanceMeters <= 0) return null;
  return timeMs / 1000 / (distanceMeters / 1000);
}

export function averageSpeedKmh(timeMs: number | null | undefined, distanceMeters: number): number | null {
  if (timeMs == null || timeMs <= 0 || distanceMeters <= 0) return null;
  return distanceMeters / 1000 / (timeMs / 3_600_000);
}

/** "3:35" (min:s per km). */
export function formatPace(secondsPerKm: number | null | undefined): string {
  if (secondsPerKm == null || !Number.isFinite(secondsPerKm)) return "—";
  const total = Math.round(secondsPerKm);
  return `${Math.floor(total / 60)}:${pad(total % 60)}`;
}

export function formatSpeed(kmh: number | null | undefined): string {
  if (kmh == null || !Number.isFinite(kmh)) return "—";
  return kmh.toLocaleString("es-BO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Signed difference, e.g. "+1:05" / "−0:12". */
export function formatDifference(ms: number): string {
  const sign = ms < 0 ? "−" : "+";
  return sign + formatDuration(Math.abs(ms));
}
