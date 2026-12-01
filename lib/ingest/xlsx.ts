/**
 * Minimal, dependency-light XLSX reader used by the import pipeline.
 * It preserves what matters for data integrity: cell type, number format,
 * formulas (so formula-derived values can be flagged), error values (#N/A),
 * hidden sheets/rows and merged ranges.
 */
import { unzipSync, strFromU8 } from "fflate";
import { XMLParser } from "fast-xml-parser";

export type CellType = "number" | "string" | "boolean" | "error" | "empty";

export interface Cell {
  ref: string;
  row: number;
  col: number; // 1-based
  type: CellType;
  value: string | number | boolean | null;
  formula: string | null;
  numFmt: string;
}

export interface Sheet {
  name: string;
  hidden: boolean;
  rows: Map<number, Map<number, Cell>>;
  hiddenRows: Set<number>;
  merges: string[];
}

export interface Workbook {
  sheets: Sheet[];
  /** dcterms:modified from docProps/core.xml, when present. */
  modified: string | null;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  isArray: (name) => ["sheet", "row", "c", "si", "r", "Relationship", "numFmt", "xf", "mergeCell"].includes(name),
});

const BUILTIN_FORMATS: Record<number, string> = {
  0: "General", 1: "0", 2: "0.00", 9: "0%", 14: "m/d/yyyy", 18: "h:mm AM/PM", 19: "h:mm:ss AM/PM",
  20: "h:mm", 21: "h:mm:ss", 22: "m/d/yyyy h:mm", 45: "mm:ss", 46: "[h]:mm:ss", 47: "mm:ss.0", 49: "@",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type X = any;

function textOf(node: X): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object") {
    if ("#text" in node) return String(node["#text"]);
    // Rich text: <si><r><t>..</t></r>...</si>
    let out = "";
    if (node.t !== undefined) out += textOf(node.t);
    if (node.r !== undefined) out += (node.r as X[]).map((r) => textOf(r.t)).join("");
    return out;
  }
  return "";
}

export function colToNumber(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

export function numberToCol(n: number): string {
  let s = "";
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function resolveTarget(target: string): string {
  const t = target.replace(/^\//, "");
  return t.startsWith("xl/") ? t : `xl/${t}`;
}

export function readWorkbook(data: Uint8Array): Workbook {
  const files = unzipSync(data);
  const read = (path: string): string | null => (files[path] ? strFromU8(files[path]!) : null);

  const wbXml = read("xl/workbook.xml");
  if (!wbXml) throw new Error("Archivo XLSX inválido: falta xl/workbook.xml");
  const wb = parser.parse(wbXml);
  const rels = parser.parse(read("xl/_rels/workbook.xml.rels") ?? "<Relationships/>");
  const relMap = new Map<string, string>();
  for (const r of (rels.Relationships?.Relationship ?? []) as X[]) relMap.set(r["@_Id"], resolveTarget(r["@_Target"]));

  // Shared strings
  const sst: string[] = [];
  const sstXml = read("xl/sharedStrings.xml");
  if (sstXml) for (const si of (parser.parse(sstXml).sst?.si ?? []) as X[]) sst.push(textOf(si));

  // Styles -> number format per style index
  const fmtById = new Map<number, string>(Object.entries(BUILTIN_FORMATS).map(([k, v]) => [Number(k), v]));
  const xfFormats: string[] = [];
  const stylesXml = read("xl/styles.xml");
  if (stylesXml) {
    const st = parser.parse(stylesXml).styleSheet;
    for (const nf of (st?.numFmts?.numFmt ?? []) as X[]) fmtById.set(Number(nf["@_numFmtId"]), nf["@_formatCode"]);
    for (const xf of (st?.cellXfs?.xf ?? []) as X[]) xfFormats.push(fmtById.get(Number(xf["@_numFmtId"] ?? 0)) ?? "General");
  }

  const sheets: Sheet[] = [];
  for (const s of (wb.workbook?.sheets?.sheet ?? []) as X[]) {
    const target = relMap.get(s["@_r:id"]);
    const xml = target ? read(target) : null;
    if (!xml) continue;
    const ws = parser.parse(xml).worksheet;
    const rows = new Map<number, Map<number, Cell>>();
    const hiddenRows = new Set<number>();
    for (const r of (ws?.sheetData?.row ?? []) as X[]) {
      const rowNum = Number(r["@_r"]);
      if (r["@_hidden"] === "1" || r["@_hidden"] === "true") hiddenRows.add(rowNum);
      const cells = new Map<number, Cell>();
      for (const c of (r.c ?? []) as X[]) {
        const ref: string = c["@_r"];
        const m = /^([A-Z]+)(\d+)$/.exec(ref);
        if (!m) continue;
        const col = colToNumber(m[1]!);
        const t: string | undefined = c["@_t"];
        const numFmt = xfFormats[Number(c["@_s"] ?? 0)] ?? "General";
        const formula = c.f !== undefined ? textOf(c.f) || null : null;
        const raw = c.v !== undefined ? textOf(c.v) : undefined;
        let type: CellType = "empty";
        let value: Cell["value"] = null;
        if (t === "s" && raw !== undefined) {
          type = "string";
          value = sst[Number(raw)] ?? "";
        } else if (t === "inlineStr") {
          type = "string";
          value = textOf(c.is);
        } else if (t === "str" && raw !== undefined) {
          type = "string";
          value = raw;
        } else if (t === "b" && raw !== undefined) {
          type = "boolean";
          value = raw === "1";
        } else if (t === "e") {
          type = "error";
          value = raw ?? "#ERROR";
        } else if (raw !== undefined && raw !== "") {
          type = "number";
          value = Number(raw);
        }
        if (type === "string" && value === "") type = "empty";
        cells.set(col, { ref, row: rowNum, col, type, value, formula, numFmt });
      }
      rows.set(rowNum, cells);
    }
    const merges = ((ws?.mergeCells?.mergeCell ?? []) as X[]).map((mc) => mc["@_ref"] as string);
    sheets.push({ name: s["@_name"], hidden: s["@_state"] === "hidden" || s["@_state"] === "veryHidden", rows, hiddenRows, merges });
  }
  const core = read("docProps/core.xml");
  const modified = core ? (/<dcterms:modified[^>]*>([^<]+)<\/dcterms:modified>/.exec(core)?.[1] ?? null) : null;
  return { sheets, modified };
}

export function isTimeFormat(numFmt: string): boolean {
  const f = numFmt.toLowerCase().replace(/"[^"]*"/g, "");
  return /(^|[^a-z])(h|hh|\[h\]|mm|ss|\[mm\])([^a-z]|$)/.test(f) || /mm:ss|h:mm/.test(f);
}
