import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRIVACY } from "@/config/event";
import { runPipeline, type SourceSpec } from "@/lib/ingest/pipeline";
import { buildPublicDataset } from "@/lib/privacy/publish";
import { resultsCsv } from "@/lib/export/results-export";
import { PublicDataset } from "@/schemas";
import { buildXlsx, t } from "../fixtures/factory";

const HEADER = ["Puesto", "N° dorsal", "Nombre completo", "Sexo", "Categoría", "Club / Equipo", "Tiempo Chip", "Tiempo Gral."];
const SRC: SourceSpec = { sourceId: "fixture", raceId: "5k", file: "fixture.xlsx", primarySheet: "Resultados generales", crossCheckSheets: ["Por categorías"] };

function fixture() {
  return buildXlsx([
    {
      name: "Resultados generales",
      rows: [
        ["CARRERA DE PRUEBA"],
        ["Fecha:", "29/11/2026", null, "Hora de Partida:", 0.2965740740740741, null, "Distancia:", "5K"],
        [],
        HEADER,
        [1, 7, "Ana  Prueba Uno ", "Femenino", "MAYOR 20 A 35 (5 Km.)", "Ninguno", t(20, 0), t(20, 2)],
        [2, "0008", "Beatriz Prueba", "Femenino", "MASTER  35 + AÑOS  ( 5 Km.)", "Club X", { f: "+G9-L10", v: t(25, 0) }, t(21, 0)],
        [3, 9, "Carla Prueba", "Femenino", "JUVENIL 15 A 19 (5 Km.)", "=cmd()", t(21, 30), t(21, 31)],
        [4, 10, { e: "#N/A" }, { e: "#N/A" }, { e: "#N/A" }, null, t(22, 0), t(22, 0)],
        [5, 11, "Dario Prueba", "Masculino", "MAYOR 20 A 35 (5 Km.)", null, t(23, 0), t(23, 1)],
      ],
    },
    {
      name: "Por categorías",
      rows: [HEADER, ["1º", 7, "Ana Prueba Uno", "Femenino", "MAYOR 20 A 35 (5 Km.)", null, t(20, 0), t(20, 2)]],
    },
  ]);
}

function run(registry = { ids: {} as Record<string, string> }, bytes = fixture()) {
  return runPipeline({ sources: [SRC], readFile: () => bytes, registry, corrections: [] });
}

describe("import pipeline (synthetic fixture)", () => {
  it("imports, normalizes and validates every row", () => {
    const out = run();
    const codes = out.issues.map((i) => i.code);
    expect(out.entries).toHaveLength(5);
    const byBib = new Map(out.entries.map((e) => [e.bibNumber, e]));
    expect(byBib.get("7")!.fullName).toBe("Ana Prueba Uno");
    expect(byBib.get("7")!.club).toBeNull();
    expect(byBib.get("8")!.categoryId).toBe("master"); // irregular spacing in category label
    expect(byBib.get("8")!.chipTimeMs).toBeNull(); // chip > gun is withheld, not trusted
    expect(codes).toContain("FORMULA_VALUE");
    expect(codes).toContain("CHIP_GT_GUN");
    expect(byBib.get("10")!.identityStatus).toBe("unmatched");
    expect(codes).toContain("UNMATCHED_TIMING_RECORD");
    expect(codes).toContain("CROSSCHECK_MISSING");
    expect(out.races[0]).toMatchObject({ sourceRows: 5, imported: 5, identified: 4, unidentified: 1, finishers: 5, startTimeLocal: "07:07:04" });
    expect(out.issues.filter((i) => i.level === "blocking")).toHaveLength(0);
  });

  it("is idempotent: the same input and registry give identical output and IDs", () => {
    const registry = { ids: {} as Record<string, string> };
    const a = run(registry);
    const b = run(registry);
    expect(b.idsCreated).toBe(0);
    expect(b.entries.map((e) => e.entryId)).toEqual(a.entries.map((e) => e.entryId));
    const da = buildPublicDataset({ ranked: a.ranked, awards: a.awards, races: a.races, checksums: a.checksums, generatedAt: "x" });
    const db = buildPublicDataset({ ranked: b.ranked, awards: b.awards, races: b.races, checksums: b.checksums, generatedAt: "x" });
    expect(db.version).toBe(da.version);
  });

  it("keeps entry IDs stable when a name is corrected", () => {
    const registry = { ids: {} as Record<string, string> };
    const first = run(registry);
    const id = first.entries.find((e) => e.bibNumber === "7")!.entryId;
    const corrected = runPipeline({
      sources: [SRC],
      readFile: () => fixture(),
      registry,
      corrections: [{ id: "c1", entryId: id, field: "fullName", newValue: "Ana Corregida", reason: "Pedido de la atleta", approvedBy: "Organización", date: "2026-12-02" }],
    });
    const e = corrected.entries.find((x) => x.entryId === id)!;
    expect(e.fullName).toBe("Ana Corregida");
    expect(corrected.correctionsApplied[0]!.previous).toBe("Ana Prueba Uno");
  });

  it("flags duplicate bibs as blocking", () => {
    const bytes = buildXlsx([
      { name: "Resultados generales", rows: [HEADER, [1, 5, "A Uno", "Femenino", "MAYOR 20 A 35 (5 Km.)", null, t(20, 0), t(20, 0)], [2, 5, "B Dos", "Femenino", "MAYOR 20 A 35 (5 Km.)", null, t(21, 0), t(21, 0)]] },
    ]);
    const out = run(undefined, bytes);
    expect(out.issues.some((i) => i.code === "DUPLICATE_BIB" && i.level === "blocking")).toBe(true);
  });

  it("flags unknown categories and invalid times as blocking", () => {
    const bytes = buildXlsx([
      { name: "Resultados generales", rows: [HEADER, [1, 5, "A Uno", "Femenino", "INFANTIL 6 A 10", null, "abc", "12:99"]] },
    ]);
    const codes = run(undefined, bytes).issues.filter((i) => i.level === "blocking").map((i) => i.code);
    expect(codes).toContain("UNKNOWN_CATEGORY");
    expect(codes).toContain("INVALID_TIME");
  });

  it.each([false, true])("applies the privacy policy: restricted names never reach the public dataset (initials exports: %s)", (minorsExportsWithInitials) => {
    const out = run();
    const privacy = { ...PRIVACY, minorsPublicationAuthorized: false, minorsExportsWithInitials };
    const ds = PublicDataset.parse(buildPublicDataset({ ranked: out.ranked, awards: out.awards, races: out.races, checksums: out.checksums, generatedAt: "x", privacy }));
    const json = JSON.stringify(ds);
    expect(json).not.toContain("Carla Prueba");
    const carla = ds.entries.find((e) => e.bib === "9")!;
    expect(carla).toMatchObject({ displayName: "Carla P.", visibility: "restricted", certificateAvailable: minorsExportsWithInitials, socialPreviewAllowed: false, indexable: false, club: null });
    const anon = ds.entries.find((e) => e.bib === "10")!;
    expect(anon).toMatchObject({ displayName: null, profileAvailable: false, certificateAvailable: false });
    const ana = ds.entries.find((e) => e.bib === "7")!;
    expect(ana).toMatchObject({ visibility: "public", certificateAvailable: true });
  });

  it("exports UTF-8 CSV with Spanish headers and formula protection", () => {
    const out = run();
    const ds = buildPublicDataset({ ranked: out.ranked, awards: out.awards, races: out.races, checksums: out.checksums, generatedAt: "x" });
    const csv = resultsCsv(ds.entries.filter((e) => e.raceId === "5k"), "5K");
    expect(csv.startsWith("﻿Puesto general;Dorsal;Corredor")).toBe(true);
    expect(csv).toContain("1;7;Ana Prueba Uno;Damas;Mayor;1;1;20:02;20:00;4:00;Finalizó;5K");
    expect(csv).toContain("Corredor sin identificar");
    expect(csv).not.toMatch(/;=cmd/);
  });
});

const RAW = path.resolve(__dirname, "../../data/raw/5k/CARRERA BENEFICA RESULTADOS.xlsx");

describe.skipIf(!existsSync(RAW))("import pipeline (official 5K file, when available locally)", () => {
  const out = runPipeline({
    sources: [{ ...SRC, sourceId: "cronosports-5k", file: RAW }],
    readFile: (f) => new Uint8Array(readFileSync(f)),
    registry: JSON.parse(readFileSync(path.resolve(__dirname, "../../data/entry-ids.json"), "utf8")),
    corrections: [],
  });

  it("reconciles record counts with the source", () => {
    expect(out.races[0]).toMatchObject({ sourceRows: 146, imported: 146, identified: 144, unidentified: 2, finishers: 146 });
    expect(out.idsCreated).toBe(0);
    expect(out.issues.filter((i) => i.level === "blocking")).toHaveLength(0);
  });

  it("matches every calculated category podium with the official category sheet", () => {
    expect(out.issues.filter((i) => i.code === "AWARD_DISCREPANCY")).toHaveLength(0);
    expect(out.issues.filter((i) => i.code === "AWARD_MATCH")).toHaveLength(6);
  });

  it("publishes exactly what the committed public dataset contains", () => {
    const ds = buildPublicDataset({ ranked: out.ranked, awards: out.awards, races: out.races, checksums: out.checksums, generatedAt: "x" });
    const published = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/public/results.json"), "utf8"));
    expect(ds.version).toBe(published.version);
  });
});
