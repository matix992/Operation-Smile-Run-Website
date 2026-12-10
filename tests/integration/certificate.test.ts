import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { PRIVACY } from "@/config/event";
import { isInitialsOnly } from "@/tests/fixtures/restricted-names";
import { brandAssets } from "@/lib/certificates/assets";
import { A4_DESIGN, certificateScene } from "@/lib/certificates/certificate-a4";
import { bibCardData, CERT_H, CERT_W, certificatePdf, exportBytes, exportKey, PDF_H, PDF_W, storyPng } from "@/lib/certificates/certificate";
import { bibCardScene, mix, type Prim, type TextPrim } from "@/lib/certificates/scene";
import { STORY, storyScene } from "@/lib/certificates/story";
import { getDataset } from "@/lib/data/results";
import { exportFilename, type ParticipantExportData } from "@/lib/exports/model";
import { exportFor } from "@/lib/exports/server";

/** The published dataset, as the routes see it. */
const entries = getDataset().entries;
const exports = entries.map((e) => ({ e, r: exportFor(e) }));
const eligible = exports.flatMap(({ e, r }) => (r.eligible ? [{ e, d: r.data }] : []));
const mikaela = eligible.find(({ d }) => d.publicDisplayName === "Mikaela Prado")!;

/** CERT_OUT=dir npx vitest run tests/integration/certificate.test.ts writes samples for a visual check. */
function dump(name: string, bytes: Uint8Array) {
  const dir = process.env.CERT_OUT;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, name), bytes);
}

/** Text primitives with absolute positions (groups flattened; rotation ignored: only the bib and badge rotate). */
function texts(prims: Prim[]): TextPrim[] {
  return prims.flatMap((p) => (p.kind === "text" ? [p] : p.kind === "group" ? texts(p.children) : []));
}
const left = (t: TextPrim) => (t.align === "left" ? t.x : t.align === "center" ? t.x - t.width / 2 : t.x - t.width);

describe("exports from the published dataset", () => {
  it("only finishers allowed by the privacy policy, with a complete result, are eligible", () => {
    expect(eligible.length).toBeGreaterThan(0);
    for (const { e, d } of eligible) {
      expect(e.status).toBe("FINISHED");
      expect(d.publicDisplayName).toBe(e.displayName);
      if (e.visibility === "restricted") {
        // Minors: only the published first name + initials, never a full name.
        expect(PRIVACY.minorsExportsWithInitials).toBe(true);
        expect(d.fullName).toBeNull();
        expect(isInitialsOnly(d.publicDisplayName)).toBe(true);
      } else {
        expect(e.visibility).toBe("public");
        expect(d.fullName).toBe(e.displayName);
      }
      expect(d.participantId).toBe(e.entryId);
      expect(d.bibNumber).toBe(e.bib);
    }
    for (const { e, r } of exports) {
      const allowed = e.visibility === "public" || (e.visibility === "restricted" && PRIVACY.minorsExportsWithInitials === true);
      if (!allowed || e.status !== "FINISHED") expect(r.eligible).toBe(false);
    }
  });

  it("lays out every eligible certificate and Story inside the page, with no missing values", async () => {
    const { cert } = await brandAssets();
    for (const { d } of eligible) {
      const pages: [Prim[], number, number][] = [
        [certificateScene(d, 1, cert.metrics), A4_DESIGN.width, A4_DESIGN.height],
        [storyScene(d, cert.metrics), STORY.width, STORY.height],
      ];
      for (const [prims, W, H] of pages) {
        const ts = texts(prims);
        for (const t of ts) {
          expect(t.text, d.participantId).not.toMatch(/undefined|null|NaN|\[object/);
          expect(left(t), `${d.participantId} "${t.text}"`).toBeGreaterThanOrEqual(0);
          expect(left(t) + t.width, `${d.participantId} "${t.text}"`).toBeLessThanOrEqual(W + 0.01);
          expect(t.y).toBeLessThanOrEqual(H);
        }
        const name = ts.filter((t) => t.font === "name").map((t) => t.text).join(" ");
        expect(name).toContain(d.publicDisplayName.toLocaleUpperCase("es").split(" ")[0]!);
      }
    }
  });

  it("renders a vector A4-landscape PDF with metadata", async () => {
    const bytes = await certificatePdf(mikaela.d);
    dump(exportFilename(mikaela.d, "certificado", "pdf"), bytes);
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getSize()).toEqual({ width: PDF_W, height: PDF_H });
    expect(doc.getTitle()).toContain("Mikaela Prado");
    expect(doc.getSubject()).toContain(`dorsal ${mikaela.d.bibNumber}`);
  });

  it("renders the 1080×1920 Story", async () => {
    const png = await storyPng(mikaela.d);
    dump(exportFilename(mikaela.d, "historia", "png"), png);
    const view = new DataView(png.buffer, png.byteOffset);
    expect(view.getUint32(0)).toBe(0x89504e47);
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([1080, 1920]);
  });

  it("caches by participant, fingerprint, template and format, never by name", async () => {
    const d = mikaela.d;
    const a = exportBytes(d, "certificado-pdf");
    expect(exportBytes(d, "certificado-pdf")).toBe(a);
    expect((await a).byteLength).toBeGreaterThan(1000);
    expect(exportKey(d, "certificado-pdf")).not.toContain("Mikaela");
    const corrected: ParticipantExportData = { ...d, fingerprint: "0badc0de" };
    expect(exportKey(corrected, "certificado-pdf")).not.toBe(exportKey(d, "certificado-pdf"));
    expect(exportKey(d, "historia-png")).not.toBe(exportKey(d, "certificado-pdf"));
  });
});

describe("bib card (Open Graph image)", () => {
  it("maps a result to the bib and keeps the text inside the image", async () => {
    const { cert } = await brandAssets();
    const d = bibCardData(mikaela.e);
    expect(d).toMatchObject({ bib: "137", distance: "5K", name: "Mikaela Prado", variant: "amarillo" });
    expect(d.stats[0]!.value).toBe("21:44");
    for (const t of texts(bibCardScene(d, CERT_W, CERT_H, cert.metrics))) {
      expect(left(t)).toBeGreaterThanOrEqual(0);
      expect(left(t) + t.width).toBeLessThanOrEqual(CERT_W);
    }
  });

  it("blends the speed lines as solid token colours", () => {
    expect(mix("#ffffff", "#000000", 0.5)).toBe("#808080");
  });
});
