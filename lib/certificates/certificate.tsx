import "server-only";
/**
 * Generated graphics of a runner, all from the published dataset:
 *  - Bib card (1200×630 PNG): the runner's Open Graph / WhatsApp image (./scene.ts).
 *  - Certificate (./certificate-a4.ts): vector A4 landscape PDF (one page, real
 *    text in subset fonts, logos as paths) and a PNG preview of the same layout.
 *  - Instagram Story (./story.ts): 1080×1920 PNG.
 * Generated on demand for one runner and kept in a small in-memory LRU keyed by
 * participant, result fingerprint, format and template version, so corrected
 * results or a new design always produce new files.
 */
import { ImageResponse } from "next/og";
import { PDFDocument } from "pdf-lib";
import { EVENT, getRaceConfig } from "@/config/event";
import { bibDisplay, categoryDivisionLabel, entryName } from "@/lib/data/labels";
import { getDataset } from "@/lib/data/results";
import type { ParticipantExportData } from "@/lib/exports/model";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";
import { brandAssets } from "./assets";
import { A4_DESIGN, certificateScene, certificateTitle } from "./certificate-a4";
import { drawPrims, embedSceneFonts } from "./render-pdf";
import { SceneArt } from "./render-satori";
import { bibCardScene, type BibCardData } from "./scene";
import { STORY, storyScene } from "./story";

// ------------------------------------------------------------------ bib card (Open Graph)

export const CERT_W = 1200;
export const CERT_H = 630;

export function bibCardData(e: PublicEntry): BibCardData {
  const race = getRaceConfig(e.raceId);
  const distance = race?.name ?? e.raceId.toUpperCase();
  const award = e.awards[0];
  const stats: BibCardData["stats"] = [{ value: formatDuration(e.officialTimeMs), label: "Tiempo oficial" }];
  if (e.paceSecondsPerKm != null) stats.push({ value: formatPace(e.paceSecondsPerKm), label: "Ritmo min/km" });
  if (e.overallRank != null) stats.push({ value: place(e.overallRank, e.overallRankPopulation), label: "Puesto general" });
  if (e.categoryId && e.categoryRank != null) stats.push({ value: place(e.categoryRank, e.categoryRankPopulation), label: `Puesto ${categoryDivisionLabel(e)}` });
  return {
    bib: bibDisplay(e.bib),
    distance,
    name: entryName(e),
    kicker: award ? `Certificado finisher · ${award.position}.º ${award.label}` : "Certificado finisher",
    stats,
    variant: distance === "5K" ? "amarillo" : "blanco",
  };
}

const place = (rank: number, population: number | null) => (population ? `${rank} de ${population}` : String(rank));

/** The runner's share image: the bib with the result (1200×630). */
export async function bibCardImage(e: PublicEntry): Promise<ImageResponse> {
  const { fonts, cert } = await brandAssets();
  const prims = bibCardScene(bibCardData(e), CERT_W, CERT_H, cert.metrics);
  return new ImageResponse(<SceneArt prims={prims} m={cert.metrics} W={CERT_W} H={CERT_H} />, { width: CERT_W, height: CERT_H, fonts });
}

// ------------------------------------------------------------------ certificate

/** A4 landscape in points: 297 × 210 mm. */
export const PDF_W = 841.89;
export const PDF_H = 595.28;
/** PNG preview of the certificate: 1.5 × the design (1685 × 1191; the page's preview uses these numbers). */
export const CERT_PNG_W = Math.round(A4_DESIGN.width * 1.5);
export const CERT_PNG_H = Math.round(A4_DESIGN.height * 1.5);

export async function certificatePdf(d: ParticipantExportData): Promise<Uint8Array> {
  const { cert } = await brandAssets();
  const prims = certificateScene(d, PDF_W / A4_DESIGN.width, cert.metrics);
  const pdf = await PDFDocument.create();
  const fonts = await embedSceneFonts(pdf, prims, cert.bytes);
  const page = pdf.addPage([PDF_W, PDF_H]);
  drawPrims(page, prims, fonts);

  const published = new Date(getDataset().generatedAt);
  pdf.setTitle(`${certificateTitle(d)} — ${d.publicDisplayName} — ${EVENT.campaignName}`, { showInWindowTitleBar: true });
  pdf.setAuthor(EVENT.organizer);
  pdf.setSubject(`${d.distanceLabel} · dorsal ${d.bibNumber} · ${d.officialTimeFormatted}`);
  pdf.setKeywords([EVENT.mark, EVENT.campaignName, d.distanceBib, certificateTitle(d).toLowerCase()]);
  pdf.setCreator(EVENT.mark);
  pdf.setProducer(EVENT.campaignName);
  pdf.setLanguage("es-BO");
  pdf.setCreationDate(published);
  pdf.setModificationDate(published);
  return pdf.save();
}

async function png(node: React.ReactElement, width: number, height: number): Promise<Uint8Array> {
  const { fonts } = await brandAssets();
  const res = new ImageResponse(node, { width, height, fonts });
  return new Uint8Array(await res.arrayBuffer());
}

export async function certificatePng(d: ParticipantExportData): Promise<Uint8Array> {
  const { cert } = await brandAssets();
  const prims = certificateScene(d, CERT_PNG_W / A4_DESIGN.width, cert.metrics);
  return png(<SceneArt prims={prims} m={cert.metrics} W={CERT_PNG_W} H={CERT_PNG_H} />, CERT_PNG_W, CERT_PNG_H);
}

// ------------------------------------------------------------------ Instagram Story

export async function storyPng(d: ParticipantExportData): Promise<Uint8Array> {
  const { cert } = await brandAssets();
  const prims = storyScene(d, cert.metrics);
  return png(<SceneArt prims={prims} m={cert.metrics} W={STORY.width} H={STORY.height} />, STORY.width, STORY.height);
}

// ------------------------------------------------------------------ cache

export type ExportFormat = "certificado-pdf" | "certificado-png" | "historia-png";

const MAX_CACHED = 240;
const cache = new Map<string, Promise<Uint8Array>>();

/** Cache key: never by name; always by participant, result fingerprint and template. */
export function exportKey(d: ParticipantExportData, format: ExportFormat): string {
  return [d.eventId, d.participantId, d.resultRevision, d.fingerprint, d.templateVersion, format].join(":");
}

/** Export bytes, generated once per key (LRU in memory). A failed render is not cached. */
export function exportBytes(d: ParticipantExportData, format: ExportFormat): Promise<Uint8Array> {
  const key = exportKey(d, format);
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const job = (format === "certificado-pdf" ? certificatePdf(d) : format === "certificado-png" ? certificatePng(d) : storyPng(d)).catch((err) => {
    cache.delete(key);
    throw err;
  });
  cache.set(key, job);
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value!);
  return job;
}
