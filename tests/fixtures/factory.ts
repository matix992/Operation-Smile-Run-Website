/**
 * SYNTHETIC test fixtures only. Never used by the application or published.
 */
import { zipSync, strToU8 } from "fflate";
import type { CanonicalEntry } from "@/schemas";

let n = 0;
export function entry(p: Partial<CanonicalEntry> & { bib: string }): CanonicalEntry {
  n++;
  const { bib, ...rest } = p;
  return {
    entryId: `5k-t${String(n).padStart(5, "0")}`,
    raceId: "5k",
    bibNumber: bib,
    fullName: `Atleta Prueba ${bib}`,
    firstName: null,
    lastName: null,
    competitionDivision: "femenino",
    categoryId: "mayor",
    categorySourceLabel: null,
    ageOnRaceDay: null,
    club: null,
    resultStatus: "FINISHED",
    identityStatus: "verified",
    gunTimeMs: 1_500_000,
    chipTimeMs: 1_499_000,
    officialTimeMs: 1_500_000,
    penaltyTimeMs: null,
    suppliedPosition: null,
    sourceReference: { sourceId: "test", file: "test.xlsx", sheet: "Hoja", row: 1 },
    reviewNotes: [],
    updatedAt: "2026-11-29T00:00:00Z",
    ...rest,
  };
}

type Cell = string | number | null | { f: string; v: number } | { e: string };

/** Builds a minimal but valid .xlsx with one or more sheets (inline strings, mm:ss number format). */
export function buildXlsx(sheets: { name: string; rows: Cell[][]; hidden?: boolean }[]): Uint8Array {
  const col = (i: number) => String.fromCharCode(65 + i);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const files: Record<string, Uint8Array> = {};
  files["[Content_Types].xml"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
  );
  files["_rels/.rels"] = strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  files["xl/workbook.xml"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"${s.hidden ? ' state="hidden"' : ""}/>`).join("")}</sheets></workbook>`,
  );
  files["xl/_rels/workbook.xml.rels"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  );
  files["xl/styles.xml"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="45" applyNumberFormat="1"/></cellXfs></styleSheet>`,
  );
  sheets.forEach((s, si) => {
    const rows = s.rows
      .map((r, ri) => {
        const cells = r
          .map((v, ci) => {
            const ref = `${col(ci)}${ri + 1}`;
            if (v == null) return "";
            if (typeof v === "string") return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
            if (typeof v === "number") return `<c r="${ref}"${v < 1 && v > 0 ? ' s="1"' : ""}><v>${v}</v></c>`;
            if ("e" in v) return `<c r="${ref}" t="e"><v>${v.e}</v></c>`;
            return `<c r="${ref}" s="1"><f>${esc(v.f)}</f><v>${v.v}</v></c>`;
          })
          .join("");
        return `<row r="${ri + 1}">${cells}</row>`;
      })
      .join("");
    files[`xl/worksheets/sheet${si + 1}.xml`] = strToU8(
      `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`,
    );
  });
  return zipSync(files);
}

/** Excel day fraction for m:ss */
export const t = (m: number, s: number, ms = 0) => (m * 60_000 + s * 1000 + ms) / 86_400_000;
