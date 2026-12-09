/**
 * Renders the certificate (PDF + PNG) and the Instagram Story (PNG) for every
 * variant and checks the files. EXPORT_OUT=<dir> writes the samples for the
 * visual comparison with EXAMPLES/:
 *   EXPORT_OUT=qa-exports npx vitest run tests/integration/exports-render.test.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { PRIVACY } from "@/config/event";
import { brandAssets } from "@/lib/certificates/assets";
import { certificateScene } from "@/lib/certificates/certificate-a4";
import { certificatePdf, certificatePng, CERT_PNG_H, CERT_PNG_W, exportBytes, exportKey, PDF_H, PDF_W, storyPng } from "@/lib/certificates/certificate";
import { sceneText, type Prim } from "@/lib/certificates/prims";
import { storyScene } from "@/lib/certificates/story";
import { getAwardGroups, getDataset, getEntry, getRace } from "@/lib/data/results";
import { exportFilename, resolveExport, type ParticipantExportData } from "@/lib/exports/model";
import { ctx, podiumEntry, publicEntry, race } from "../fixtures/exports";

function dump(name: string, bytes: Uint8Array) {
  const dir = process.env.EXPORT_OUT;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, name), bytes);
}

function data(r: ReturnType<typeof resolveExport>): ParticipantExportData {
  if (!r.eligible) throw new Error(`not eligible: ${r.reason} ${r.detail ?? ""}`);
  return r.data;
}

// Typography fixture reproducing the participant reference (not a real record).
const maria = data(resolveExport(publicEntry(), ctx()));
// The winner reference is bib 275 of the real 5K results (Juvenil: restricted name). Restricted
// exports are off by default; this test enables them explicitly to compare with the design.
const e275 = getEntry("5k-2rn6ee")!;
const jhoel = data(
  resolveExport(
    { ...e275, certificateAvailable: true },
    { datasetVersion: getDataset().version, race: getRace("5k")!.stats, awardGroups: getAwardGroups("5k"), privacy: { ...PRIVACY, minorsExportsWithInitials: true } },
  ),
);
const second = data(resolveExport(...withPodium("5k:master:femenino", 2, "Master Damas", { bib: "187", displayName: "Ana María Fernández", categoryId: "master", categoryRank: 3, categoryRankPopulation: 17 })));
const third = data(resolveExport(...withPodium("5k:mayor:masculino", 3, "Mayor Varones", { bib: "100", displayName: "Santiago Alejandro López", division: "masculino", categoryRank: 3, categoryRankPopulation: 39, divisionRank: 6, divisionRankPopulation: 71 })));
const kid = data(
  resolveExport(
    publicEntry({ entryId: "1.5k-fx0001", raceId: "1.5k", bib: "7", displayName: "José Andrés", division: "masculino", categoryId: "ninos", officialTimeMs: 512_000, gunTimeMs: 512_000, paceSecondsPerKm: 341.3, overallRank: 4, overallRankPopulation: 40, divisionRank: 3, divisionRankPopulation: 21, categoryRank: 3, categoryRankPopulation: 21 }),
    ctx({ race: race({ raceId: "1.5k", startTimeLocal: "08:00:00" }) }),
  ),
);
const longName = data(resolveExport(publicEntry({ displayName: "Valeria Fernanda Saavedra Bustillos Ñuñez", bib: "1048" }), ctx()));

function withPodium(groupId: string, position: number, label: string, p: Parameters<typeof publicEntry>[0]) {
  const { e, g } = podiumEntry(groupId, position, label, p);
  return [e, ctx({ awardGroups: [g] })] as const;
}

const variants: [string, ParticipantExportData][] = [
  ["participante", maria],
  ["podio-1", jhoel],
  ["podio-2", second],
  ["podio-3", third],
  ["1-5k", kid],
  ["nombre-largo", longName],
];

describe("certificate and Story rendering", () => {
  it("produces a one-page A4 landscape vector PDF for every variant", async () => {
    for (const [name, d] of variants) {
      const bytes = await certificatePdf(d);
      dump(`certificado-${name}.pdf`, bytes);
      const doc = await PDFDocument.load(bytes);
      expect(doc.getPageCount()).toBe(1);
      const { width, height } = doc.getPage(0).getSize();
      expect([width, height]).toEqual([PDF_W, PDF_H]);
      expect(doc.getTitle()).toContain(d.publicDisplayName);
      expect(bytes.byteLength).toBeLessThan(600_000);
    }
  }, 60_000);

  it("renders the certificate preview and the 1080×1920 opaque Story PNG", async () => {
    for (const [name, d] of variants) {
      const c = await certificatePng(d);
      dump(`certificado-${name}.png`, c);
      expect(await sharp(c).metadata()).toMatchObject({ width: CERT_PNG_W, height: CERT_PNG_H, format: "png" });
      const s = await storyPng(d);
      dump(`historia-${name}.png`, s);
      const meta = await sharp(s).metadata();
      expect(meta).toMatchObject({ width: 1080, height: 1920, format: "png" });
      expect((await sharp(s).stats()).isOpaque).toBe(true);
    }
  }, 120_000);

  it("never prints undefined/null/NaN, and only the runner's own data", async () => {
    const { cert } = await brandAssets();
    for (const [, d] of variants) {
      for (const prims of [certificateScene(d, 1, cert.metrics), storyScene(d, cert.metrics)] as Prim[][]) {
        const all = sceneText(prims).join(" | ");
        expect(all).not.toMatch(/undefined|null|NaN|Infinity|Invalid Date/);
        expect(all).toContain(d.officialTimeFormatted);
        expect(all.toLocaleUpperCase("es")).toContain(d.publicDisplayName.toLocaleUpperCase("es").split(" ")[0]!);
        if (d.participantId !== maria.participantId) expect(all).not.toMatch(/MARÍA F\. R\./);
        if (d.participantId !== jhoel.participantId) expect(all).not.toMatch(/JHOEL/);
      }
    }
  });

  it("caches by participant, result fingerprint and template, never by name", async () => {
    const twin = { ...maria, participantId: "5k-other1" };
    expect(exportKey(maria, "historia-png")).not.toBe(exportKey(twin, "historia-png"));
    expect(exportKey(maria, "historia-png")).toContain(maria.fingerprint);
    expect(exportKey(maria, "historia-png")).not.toContain(maria.publicDisplayName);
    const a = exportBytes(maria, "certificado-pdf");
    expect(exportBytes(maria, "certificado-pdf")).toBe(a);
    expect(await a).toEqual(await certificatePdf(maria));
  }, 60_000);

  it("names files by bib and podium place", () => {
    expect(exportFilename(maria, "certificado", "pdf")).toBe("Certificado_OPSRUN26_Dorsal-132.pdf");
    expect(exportFilename(jhoel, "certificado", "pdf")).toBe("Certificado_Podio_1_OPSRUN26_Dorsal-275.pdf");
    expect(exportFilename(second, "historia", "png")).toBe("Historia_Podio_2_OPSRUN26_Dorsal-187.png");
    expect(exportFilename(third, "historia", "png")).toBe("Historia_Podio_3_OPSRUN26_Dorsal-100.png");
  });
});
