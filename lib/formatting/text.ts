/** Text normalization shared by ingestion, search and display. */

/** Removes diacritics, lowercases, and collapses whitespace. "José  Ñuñez" -> "jose nunez". */
export function foldText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** For matching labels/headers: folded, and every non-alphanumeric run becomes one space. */
export function normalizeLabel(input: string): string {
  return foldText(input).replace(/[^a-z0-9]+/g, " ").trim();
}

/** Display-safe name: trims and collapses internal whitespace, preserving case and accents. */
export function cleanName(input: string): string {
  return input.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** Bib numbers: digits only, leading zeros removed ("0042" -> "42"). Returns null if not numeric. */
export function normalizeBib(input: string | number | null | undefined): string | null {
  if (input == null) return null;
  const s = String(input).trim();
  if (!/^\d+$/.test(s)) {
    if (typeof input === "number" && Number.isInteger(input) && input > 0) return String(input);
    return null;
  }
  const stripped = s.replace(/^0+(?=\d)/, "");
  return stripped === "0" ? null : stripped;
}

/**
 * Restricted display name: first word + initials of the rest.
 * "Ana Mérida Pérez Salvatierra" -> "Ana M. P. S." (fictitious example)
 */
export function restrictedDisplayName(fullName: string): string {
  const parts = cleanName(fullName).split(" ").filter(Boolean);
  if (parts.length === 0) return "";
  const [first, ...rest] = parts;
  const initials = rest
    .map((p) => p.replace(/[^\p{L}]/gu, ""))
    .filter(Boolean)
    .map((p) => p.charAt(0).toLocaleUpperCase("es") + ".");
  return [first, ...initials].join(" ");
}

/** Possessive-free first name for share messages ("Mikaela"). */
export function firstWord(name: string | null | undefined): string {
  return (name ?? "").split(" ")[0] ?? "";
}

/** Escapes a value for CSV and neutralizes spreadsheet formula injection. */
export function csvCell(value: string | number | null | undefined): string {
  if (value == null) return "";
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\n\r;]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function ordinal(n: number): string {
  return `${n}.º`;
}
