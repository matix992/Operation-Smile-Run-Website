/**
 * npm run audit:exports [-- --base http://localhost:3100 --concurrency 4 --save]
 *
 * Complete export coverage audit against a RUNNING server (use the production
 * build: `npm run build && npx next start -p 3100`). For every 5K entry it
 * requests the real routes the runner page uses, so the files checked are the
 * ones a runner downloads:
 *   eligible   → GET /api/certificado/{id}?formato=pdf&descargar=1
 *                GET /api/certificado/{id}?formato=png   (preview)
 *                GET /api/historia/{id}?descargar=1
 *   ineligible → the same requests must be refused (403, no file)
 *
 * Expected values are NOT taken from the app: they come from the independent
 * reconciliation (scripts/audit/reconcile_results.py → audit/*.csv), which
 * re-reads the timing workbook. Run `npm run audit:results` first.
 *
 * Checks per eligible runner:
 *  - PDF: signature, %%EOF, parses, exactly one page, A4 landscape
 *    (841.89 × 595.28 pt), text extracted from the PDF (fonts' ToUnicode maps)
 *    contains the runner's name, time, pace, overall / gender / category ranks
 *    and totals, bib, distance, category, podium badge or none, provisional
 *    notice, and no other runner's name.
 *  - PNG (Story and preview): signature, decodes, 1080 × 1920 (Story) or
 *    1685 × 1191 (preview), fully opaque.
 *  - Download name = Certificado|Historia[_Podio_N]_OPSRUN26_Dorsal-{bib}.ext,
 *    X-Export-Entry = entry ID, same fingerprint on all three files.
 * The Story is a raster image: its text cannot be read back reliably, so its
 * content is covered by the shared fingerprint (same snapshot as the verified
 * PDF), by the layout tests, and by visual inspection of samples (--save).
 *
 * Writes audit/export_coverage.csv and audit/export_coverage.json (bibs and
 * entry IDs only). Files are saved under audit/exports/ only with --save.
 * Exits 1 unless every eligible runner passes and every ineligible one is refused.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFRef, decodePDFRawStream } from "pdf-lib";
import { EVENT, getRaceConfig, PRIVACY } from "@/config/event";
import { PublicDataset, type PublicEntry } from "@/schemas";

const ROOT = process.cwd();
const AUDIT = path.join(ROOT, "audit");
const args = process.argv.slice(2);
const arg = (name: string, def: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("--") ? args[i + 1]! : def;
};
const BASE = arg("base", "http://localhost:3100").replace(/\/$/, "");
const CONCURRENCY = Math.max(1, Math.min(8, Number(arg("concurrency", "4"))));
const SAVE = args.includes("--save");
const RETRIES = 2;

// ------------------------------------------------------------------ inputs

function readCsv(file: string): Record<string, string>[] {
  const text = readFileSync(file, "utf8").replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head!.map((h, i) => [h, r[i] ?? ""])));
}

const ds = PublicDataset.parse(JSON.parse(readFileSync(path.join(ROOT, "data/public/results.json"), "utf8")));
let recon: Record<string, string>[];
let podiumRows: Record<string, string>[];
try {
  recon = readCsv(path.join(AUDIT, "results_reconciliation.csv"));
  podiumRows = readCsv(path.join(AUDIT, "podium_verification.csv"));
} catch {
  console.error("Faltan audit/results_reconciliation.csv y audit/podium_verification.csv: ejecute antes `npm run audit:results`.");
  process.exit(2);
}
const expectedBy = new Map(recon.map((r) => [r.bib!, r]));
const raceConfig = getRaceConfig("5k")!;
const podiumColumn = raceConfig.awards.allowMultipleAwards ? "expectedBib_categoryRankOnly" : "expectedBib_noDoubleAward";

/** Expected podium of each bib under the configured rule (category podium preferred, like the published awards). */
const expectedPodium = new Map<string, { position: number; kind: "general" | "category"; group: string }>();
for (const p of [...podiumRows].sort((a, b) => (a.category ? 0 : 1) - (b.category ? 0 : 1))) {
  for (const bib of (p[podiumColumn] ?? "").split(";").filter(Boolean)) {
    if (!expectedPodium.has(bib)) expectedPodium.set(bib, { position: Number(p.position), kind: p.category ? "category" : "general", group: p.group! });
  }
}

const exportsForMinors = PRIVACY.minorsPublicationAuthorized || PRIVACY.minorsExportsWithInitials === true;
const isEligible = (e: PublicEntry, x: Record<string, string> | undefined) =>
  !!x && x.outcome !== "MISSING_FROM_SOURCE" && e.status === "FINISHED" && e.visibility !== "anonymous" && (e.visibility === "public" || exportsForMinors);

// ------------------------------------------------------------------ PDF text

function parseCmap(src: string): Map<number, string> {
  const map = new Map<number, string>();
  const hexToStr = (h: string) => {
    let s = "";
    for (let i = 0; i < h.length; i += 4) s += String.fromCodePoint(parseInt(h.slice(i, i + 4), 16));
    return s;
  };
  for (const block of src.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of block[1]!.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) map.set(parseInt(m[1]!, 16), hexToStr(m[2]!));
  }
  for (const block of src.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of block[1]!.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]+>|\[[^\]]*\])/g)) {
      const lo = parseInt(m[1]!, 16);
      const hi = parseInt(m[2]!, 16);
      if (m[3]!.startsWith("[")) {
        [...m[3]!.matchAll(/<([0-9a-fA-F]+)>/g)].forEach((d, i) => map.set(lo + i, hexToStr(d[1]!)));
      } else {
        const start = parseInt(m[3]!.slice(1, -1), 16);
        for (let c = lo; c <= hi; c++) map.set(c, String.fromCodePoint(start + (c - lo)));
      }
    }
  }
  return map;
}

function streamBytes(doc: PDFDocument, obj: unknown): Uint8Array {
  const s = obj instanceof PDFRef ? doc.context.lookup(obj) : obj;
  if (!(s instanceof PDFRawStream)) throw new Error("no es un stream");
  const filter = s.dict.lookup(PDFName.of("Filter"));
  if (filter) return decodePDFRawStream(s).decode();
  return s.contents;
}

async function pdfInfo(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const pages = doc.getPages();
  const page = pages[0]!;
  const { width, height } = page.getSize();
  const fonts = new Map<string, Map<number, string>>();
  const fontDict = page.node.Resources()?.lookup(PDFName.of("Font"), PDFDict);
  for (const [name, ref] of fontDict?.entries() ?? []) {
    const f = doc.context.lookup(ref, PDFDict);
    const tu = f.get(PDFName.of("ToUnicode"));
    if (tu) fonts.set(name.asString(), parseCmap(new TextDecoder().decode(streamBytes(doc, tu))));
  }
  const contents = page.node.Contents();
  const parts = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
  let ops = "";
  for (const p of parts) {
    try {
      ops += new TextDecoder("latin1").decode(streamBytes(doc, p)) + "\n";
    } catch {
      ops += new TextDecoder("latin1").decode(inflateSync((doc.context.lookup(p as PDFRef) as PDFRawStream).contents)) + "\n";
    }
  }
  const runs: string[] = [];
  let cmap: Map<number, string> | undefined;
  for (const m of ops.matchAll(/\/([^\s/]+)\s+[\d.]+\s+Tf|<([0-9a-fA-F]*)>\s*Tj/g)) {
    if (m[1]) cmap = fonts.get(`/${m[1]}`);
    else if (m[2] !== undefined && cmap) {
      let s = "";
      for (let i = 0; i < m[2].length; i += 4) s += cmap.get(parseInt(m[2].slice(i, i + 4), 16)) ?? "�";
      runs.push(s);
    }
  }
  return { pageCount: pages.length, width, height, runs, title: doc.getTitle() ?? "", subject: doc.getSubject() ?? "" };
}

// ------------------------------------------------------------------ PNG

/**
 * Minimal PNG reader (no dependency): signature, IHDR size and colour type, and,
 * when the image has an alpha channel, whether every pixel is fully opaque.
 * Decodes 8-bit non-interlaced images (what satori/resvg write); anything else
 * is reported as not verifiable rather than passed.
 */
function pngInfo(bytes: Uint8Array) {
  const buf = Buffer.from(bytes);
  const sig = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let interlace = 0;
  const idat: Buffer[] = [];
  for (let off = 8; sig && off + 8 <= buf.length; ) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("latin1", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8]!;
      colorType = data[9]!;
      interlace = data[12]!;
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  const hasAlpha = colorType === 4 || colorType === 6;
  let opaque: boolean | null = !hasAlpha;
  if (hasAlpha) {
    if (bitDepth !== 8 || interlace !== 0) opaque = null;
    else {
      const channels = colorType === 6 ? 4 : 2;
      const stride = width * channels;
      const raw = inflateSync(Buffer.concat(idat));
      let prev = new Uint8Array(stride);
      opaque = true;
      for (let y = 0; y < height && opaque; y++) {
        const f = raw[y * (stride + 1)]!;
        const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
        const cur = new Uint8Array(stride);
        for (let i = 0; i < stride; i++) {
          const a = i >= channels ? cur[i - channels]! : 0;
          const b = prev[i]!;
          const c = i >= channels ? prev[i - channels]! : 0;
          const x = line[i]!;
          let v: number;
          if (f === 0) v = x;
          else if (f === 1) v = x + a;
          else if (f === 2) v = x + b;
          else if (f === 3) v = x + ((a + b) >> 1);
          else {
            const pp = a + b - c;
            const pa = Math.abs(pp - a);
            const pb = Math.abs(pp - b);
            const pc = Math.abs(pp - c);
            v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          }
          cur[i] = v & 0xff;
        }
        for (let i = channels - 1; i < stride; i += channels) if (cur[i] !== 255) opaque = false;
        prev = cur;
      }
    }
  }
  return { sig, width, height, opaque, hasAlpha };
}

// ------------------------------------------------------------------ HTTP

async function get(url: string): Promise<{ status: number; headers: Headers; body: Uint8Array }> {
  let last: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(url, { headers: { "Cache-Control": "no-cache" } });
      const body = new Uint8Array(await res.arrayBuffer());
      if (res.status >= 500 && attempt < RETRIES) continue; // transient render failure: retry
      return { status: res.status, headers: res.headers, body };
    } catch (err) {
      last = err;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw last instanceof Error ? last : new Error(String(last));
}

const filenameOf = (h: Headers) => /filename="([^"]+)"/.exec(h.get("content-disposition") ?? "")?.[1] ?? "";
const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();

// ------------------------------------------------------------------ audit

type Result = Record<string, string | number>;
const entries = ds.entries.filter((e) => e.raceId === "5k");
const otherNames = entries.filter((e) => e.displayName && e.visibility === "public").map((e) => ({ id: e.entryId, upper: e.displayName!.toLocaleUpperCase("es") }));
if (SAVE) mkdirSync(path.join(AUDIT, "exports"), { recursive: true });

async function auditEntry(e: PublicEntry): Promise<Result> {
  const x = expectedBy.get(e.bib);
  const eligible = isEligible(e, x);
  const pod = expectedPodium.get(e.bib);
  const expectedVariant = !eligible ? "none" : pod ? `podio-${pod.position}-${pod.kind}` : "participacion";
  const r: Result = {
    participantId: e.entryId,
    bibNumber: e.bib,
    distance: e.raceId,
    category: e.categoryId ?? "",
    gender: e.division ?? "",
    officialTime: x?.officialTimeSource ?? "",
    categoryRank: x?.categoryRankExpected ?? "",
    eligible: String(eligible),
    expectedVariant,
    actualVariant: "",
    certificateGenerationStatus: "NOT_EXECUTED",
    certificatePreviewStatus: "NOT_EXECUTED",
    storyGenerationStatus: "NOT_EXECUTED",
    validationStatus: "FAIL",
    errorDetails: "",
  };
  const errors: string[] = [];
  const certUrl = `${BASE}/api/certificado/${e.entryId}?formato=pdf&descargar=1`;
  const prevUrl = `${BASE}/api/certificado/${e.entryId}?formato=png`;
  const storyUrl = `${BASE}/api/historia/${e.entryId}?descargar=1`;

  if (!eligible) {
    const res = await Promise.all([get(certUrl), get(storyUrl)]);
    const refused = res.every((x) => x.status === 403 && (x.headers.get("content-type") ?? "").includes("json") && !filenameOf(x.headers));
    r.certificateGenerationStatus = res[0]!.status === 403 ? "REFUSED" : `HTTP ${res[0]!.status}`;
    r.storyGenerationStatus = res[1]!.status === 403 ? "REFUSED" : `HTTP ${res[1]!.status}`;
    r.certificatePreviewStatus = "NOT_APPLICABLE";
    r.actualVariant = "none";
    if (!refused) errors.push("un resultado no elegible obtuvo un archivo");
    try {
      const msg = JSON.parse(new TextDecoder().decode(res[0]!.body)) as { motivo?: string };
      r.ineligibleReason = msg.motivo ?? "";
    } catch {
      /* not JSON */
    }
    r.validationStatus = errors.length ? "FAIL" : "PASS_REFUSED";
    r.errorDetails = errors.join("; ");
    return r;
  }

  const exp = {
    name: (e.displayName ?? "").toLocaleUpperCase("es"),
    time: x!.officialTimeSource!,
    pace: x!.paceExpected!,
    overall: x!.overallRankSource!,
    overallCount: x!.overallCountExpected!,
    gRank: x!.genderRankExpected!,
    gCount: x!.genderCountExpected!,
    cRank: x!.categoryRankExpected!,
    cCount: x!.categoryCountExpected!,
    finish: x!.finishClockExpected!,
  };
  const podSuffix = pod ? `_Podio_${pod.position}` : "";
  const fingerprints = new Set<string>();

  // --- certificate PDF
  try {
    const res = await get(certUrl);
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const b = res.body;
    fingerprints.add(res.headers.get("x-export-fingerprint") ?? "");
    const checks: string[] = [];
    if (res.headers.get("content-type") !== "application/pdf") checks.push("content-type");
    if (res.headers.get("x-export-entry") !== e.entryId) checks.push("X-Export-Entry");
    if (filenameOf(res.headers) !== `Certificado${podSuffix}_OPSRUN26_Dorsal-${e.bib}.pdf`) checks.push(`nombre de archivo ${filenameOf(res.headers)}`);
    if (new TextDecoder().decode(b.slice(0, 5)) !== "%PDF-") checks.push("firma PDF");
    if (!new TextDecoder().decode(b.slice(-32)).includes("%%EOF")) checks.push("%%EOF");
    const info = await pdfInfo(b);
    if (info.pageCount !== 1) checks.push(`${info.pageCount} páginas`);
    if (Math.abs(info.width - 841.89) > 0.5 || Math.abs(info.height - 595.28) > 0.5) checks.push(`tamaño ${info.width}×${info.height}`);
    const all = norm(info.runs.join(" "));
    const has = (s: string, what: string) => {
      if (!all.includes(norm(s))) checks.push(`falta ${what}`);
    };
    // The name may wrap onto two lines: compare without the break.
    if (!norm(info.runs.join(" ")).includes(exp.name) && !info.runs.join("").replace(/\s+/g, "").includes(exp.name.replace(/\s+/g, ""))) checks.push("falta nombre");
    has(exp.time, "tiempo oficial");
    has(exp.pace, "ritmo");
    has(`de ${exp.overallCount}`, "total general");
    if (!info.runs.includes(exp.overall)) checks.push("falta puesto general");
    if (!info.runs.includes(exp.gRank)) checks.push("falta puesto por género");
    has(`de ${exp.gCount} · categoría ${exp.cRank} de ${exp.cCount}`, "puestos de género y categoría");
    has(`Llegada ${exp.finish}`, "hora de llegada");
    has(e.bib, "dorsal");
    has("5 km", "distancia");
    has(`PUESTO ${e.division === "femenino" ? "DAMAS" : "VARONES"}`, "género");
    const catLabel = `${e.categoryId === "juvenil" ? "Juvenil" : e.categoryId === "mayor" ? "Mayor" : e.categoryId === "master" ? "Master" : "?"} ${e.division === "femenino" ? "Damas" : "Varones"}`;
    has(catLabel, "categoría");
    has(pod ? "Certificado de podio" : "Certificado de participación", "título de la variante");
    const badge = info.runs.find((t) => /^[123]°$/.test(t));
    if (pod) {
      if (badge !== `${pod.position}°`) checks.push(`insignia ${badge ?? "ausente"} ≠ ${pod.position}°`);
      has(pod.kind === "category" ? "PODIO CATEGORÍA" : "PODIO GENERAL", "tipo de podio");
      has(pod.kind === "category" ? pod.group.toLocaleUpperCase("es") : e.division === "femenino" ? "DAMAS" : "VARONES", "grupo del podio");
    } else if (badge) checks.push(`insignia ${badge} en un certificado de participación`);
    const provisional = EVENT.publicationStatus !== "official" || (!!pod && raceConfig.awards.status !== "confirmed");
    if (provisional) has("RESULTADO PROVISIONAL", "aviso provisional");
    else if (all.includes("RESULTADO PROVISIONAL")) checks.push("aviso provisional en un resultado confirmado");
    for (const o of otherNames) if (o.id !== e.entryId && !exp.name.includes(o.upper) && all.includes(o.upper)) checks.push(`contiene el nombre de ${o.id}`);
    if (!info.title.includes(e.displayName ?? "\u0000")) checks.push("metadatos (título)");
    if (!info.subject.includes(`dorsal ${e.bib}`) || !info.subject.includes(exp.time)) checks.push("metadatos (asunto)");
    r.actualVariant = info.runs.includes("Certificado de podio") ? `podio-${badge?.[0] ?? "?"}-${info.runs.includes("PODIO CATEGORÍA") ? "category" : "general"}` : "participacion";
    r.certificateBytes = b.byteLength;
    r.certificateGenerationStatus = checks.length ? "FAIL" : "PASS";
    if (checks.length) errors.push(`PDF: ${checks.join(", ")}`);
    if (SAVE) writeFileSync(path.join(AUDIT, "exports", filenameOf(res.headers) || `${e.entryId}.pdf`), b);
  } catch (err) {
    r.certificateGenerationStatus = "ERROR";
    errors.push(`PDF: ${(err as Error).message}`);
  }

  // --- certificate PNG preview and Story PNG
  for (const [url, key, w, h, prefix] of [
    [prevUrl, "certificatePreviewStatus", 1685, 1191, "Certificado"],
    [storyUrl, "storyGenerationStatus", 1080, 1920, "Historia"],
  ] as const) {
    try {
      const res = await get(url);
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      fingerprints.add(res.headers.get("x-export-fingerprint") ?? "");
      const checks: string[] = [];
      if (res.headers.get("content-type") !== "image/png") checks.push("content-type");
      if (res.headers.get("x-export-entry") !== e.entryId) checks.push("X-Export-Entry");
      const fname = filenameOf(res.headers);
      if (fname !== `${prefix}${podSuffix}_OPSRUN26_Dorsal-${e.bib}.png`) checks.push(`nombre de archivo ${fname}`);
      const p = pngInfo(res.body);
      if (!p.sig) checks.push("firma PNG");
      if (p.width !== w || p.height !== h) checks.push(`tamaño ${p.width}×${p.height}`);
      if (p.opaque === null) checks.push("transparencia no verificable");
      else if (!p.opaque) checks.push("transparencia");
      r[key] = checks.length ? "FAIL" : "PASS";
      if (key === "storyGenerationStatus") r.storyBytes = res.body.byteLength;
      if (checks.length) errors.push(`${prefix} PNG: ${checks.join(", ")}`);
      if (SAVE) writeFileSync(path.join(AUDIT, "exports", key === "storyGenerationStatus" ? fname : `Vista_${fname}`), res.body);
    } catch (err) {
      r[key] = "ERROR";
      errors.push(`${prefix} PNG: ${(err as Error).message}`);
    }
  }
  if (fingerprints.size !== 1) errors.push(`huellas distintas entre archivos (${[...fingerprints].join(", ")})`);
  r.fingerprint = [...fingerprints][0] ?? "";
  if (r.actualVariant !== expectedVariant) errors.push(`variante ${r.actualVariant} ≠ ${expectedVariant}`);
  r.validationStatus = errors.length ? "FAIL" : "PASS";
  r.errorDetails = errors.join("; ");
  return r;
}

async function main() {
// Bounded concurrency; one runner's failure never stops the others.
const results: Result[] = new Array(entries.length);
let next = 0;
let done = 0;
const started = Date.now();
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (next < entries.length) {
      const i = next++;
      const e = entries[i]!;
      try {
        results[i] = await auditEntry(e);
      } catch (err) {
        results[i] = { participantId: e.entryId, bibNumber: e.bib, validationStatus: "FAIL", errorDetails: (err as Error).message };
      }
      done++;
      if (done % 10 === 0 || done === entries.length) process.stdout.write(`  ${done}/${entries.length}\r`);
    }
  }),
);
console.log();

// Fingerprints must be unique per participant (no shared/stale snapshot).
const fp = new Map<string, string[]>();
for (const r of results) if (r.fingerprint) fp.set(String(r.fingerprint), [...(fp.get(String(r.fingerprint)) ?? []), String(r.participantId)]);
for (const [f, ids] of fp) {
  if (ids.length < 2) continue;
  for (const r of results) {
    if (!ids.includes(String(r.participantId))) continue;
    r.validationStatus = "FAIL";
    r.errorDetails += `; huella ${f} compartida`;
  }
}

const cols = [
  "participantId", "bibNumber", "distance", "gender", "category", "officialTime", "categoryRank", "eligible", "ineligibleReason", "expectedVariant", "actualVariant",
  "certificateGenerationStatus", "certificatePreviewStatus", "storyGenerationStatus", "validationStatus", "fingerprint", "certificateBytes", "storyBytes", "errorDetails",
];
const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
mkdirSync(AUDIT, { recursive: true });
writeFileSync(path.join(AUDIT, "export_coverage.csv"), [cols.join(","), ...results.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n");

const eligible = results.filter((r) => r.eligible === "true");
const count = (pred: (r: Result) => boolean) => results.filter(pred).length;
const summary = {
  base: BASE,
  datasetVersion: ds.version,
  awardRule: raceConfig.awards.allowMultipleAwards ? "category-rank (allowMultipleAwards=true)" : "no-double-award (allowMultipleAwards=false)",
  durationSeconds: Math.round((Date.now() - started) / 1000),
  entries: results.length,
  eligibleParticipants: eligible.length,
  certificatesPassed: count((r) => r.eligible === "true" && r.certificateGenerationStatus === "PASS"),
  certificatesFailed: count((r) => r.eligible === "true" && r.certificateGenerationStatus !== "PASS"),
  previewsPassed: count((r) => r.eligible === "true" && r.certificatePreviewStatus === "PASS"),
  storiesPassed: count((r) => r.eligible === "true" && r.storyGenerationStatus === "PASS"),
  storiesFailed: count((r) => r.eligible === "true" && r.storyGenerationStatus !== "PASS"),
  fullyPassed: count((r) => r.eligible === "true" && r.validationStatus === "PASS"),
  variants: Object.fromEntries(
    [...new Set(eligible.map((r) => String(r.actualVariant)))].sort().map((v) => [v, eligible.filter((r) => r.actualVariant === v).length]),
  ),
  ineligible: results.length - eligible.length,
  ineligibleRefused: count((r) => r.validationStatus === "PASS_REFUSED"),
  ineligibleByReason: Object.fromEntries(
    [...new Set(results.filter((r) => r.eligible !== "true").map((r) => String(r.ineligibleReason ?? "?")))].map((k) => [k, count((r) => r.eligible !== "true" && r.ineligibleReason === k)]),
  ),
  certificateCoverage: eligible.length ? (100 * count((r) => r.eligible === "true" && r.certificateGenerationStatus === "PASS")) / eligible.length : null,
  storyCoverage: eligible.length ? (100 * count((r) => r.eligible === "true" && r.storyGenerationStatus === "PASS")) / eligible.length : null,
  failures: results.filter((r) => r.validationStatus === "FAIL").map((r) => ({ participantId: r.participantId, bib: r.bibNumber, error: r.errorDetails })),
};
writeFileSync(path.join(AUDIT, "export_coverage.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify({ ...summary, failures: summary.failures.slice(0, 20) }, null, 2));
if (!eligible.length) {
  console.error("Ningún participante elegible: auditoría NO APLICABLE (no es un 100 %).");
  process.exitCode = 1;
} else if (summary.failures.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
