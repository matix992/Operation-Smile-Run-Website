/**
 * Generates data/sample/results.json: a FICTITIOUS dataset (about 40 runners,
 * 5K + 1.5K Niños, DNF/DSQ/DNS rows and splits) for UI work.
 *
 * It runs the same ranking, awards and privacy code as the real pipeline, so
 * the result has exactly the shape of data/public/results.json. Load it with
 * RESULTS_DATASET=sample; the site then shows a "Datos de ejemplo" banner.
 *
 *   npm run data:sample
 */
import path from "node:path";
import { RACES, type RaceConfig } from "@/config/event";
import { computeAwards } from "@/lib/awards/engine";
import { buildPublicDataset } from "@/lib/privacy/publish";
import { rankRace } from "@/lib/ranking/engine";
import { PublicDataset, type CanonicalEntry, type SplitPoint, type SplitResult } from "@/schemas";
import { ROOT, writeJson } from "./lib";

// Deterministic PRNG so the fixture is stable between runs.
let seed = 20261129;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const between = (a: number, b: number) => Math.round(a + rand() * (b - a));

const START = "07:00:00";
const START_15K = "08:15:00";

const SPLITS: Record<string, SplitPoint[]> = {
  "5k": [
    { id: "km1", label: "Km 1", distanceMeters: 1000 },
    { id: "km2-5", label: "Km 2,5", distanceMeters: 2500 },
    { id: "km4", label: "Km 4", distanceMeters: 4000 },
  ],
  "1.5k": [{ id: "km0-75", label: "750 m", distanceMeters: 750 }],
};

type Runner = {
  name: string;
  division: "femenino" | "masculino";
  categoryId: CanonicalEntry["categoryId"];
  age: number;
  status?: CanonicalEntry["resultStatus"];
  /** Drop one split reading (chip not read) */
  missSplit?: string;
};

const FIVE_K: Runner[] = [
  { name: "Valentina Rojas Mercado", division: "femenino", categoryId: "mayor", age: 27 },
  { name: "Camila Fernández Quiroga", division: "femenino", categoryId: "mayor", age: 31 },
  { name: "Lucía Antezana Vargas", division: "femenino", categoryId: "master", age: 42 },
  { name: "Daniela Soria Paz", division: "femenino", categoryId: "mayor", age: 24 },
  { name: "María José Céspedes", division: "femenino", categoryId: "master", age: 38 },
  { name: "Andrea Gutiérrez Lima", division: "femenino", categoryId: "mayor", age: 29, missSplit: "km2-5" },
  { name: "Sofía Montaño Ríos", division: "femenino", categoryId: "juvenil", age: 17 },
  { name: "Gabriela Peñaranda Salas", division: "femenino", categoryId: "master", age: 51 },
  { name: "Paola Villarroel Arce", division: "femenino", categoryId: "mayor", age: 33 },
  { name: "Isabel Zurita Ortuño", division: "femenino", categoryId: "juvenil", age: 16 },
  { name: "Natalia Claros Ibáñez", division: "femenino", categoryId: "master", age: 45 },
  { name: "Carla Saavedra Rocha", division: "femenino", categoryId: "mayor", age: 22, status: "DNF" },
  { name: "Rocío Terrazas Molina", division: "femenino", categoryId: "mayor", age: 35, status: "DNS" },
  { name: "Mateo Arandia Coca", division: "masculino", categoryId: "mayor", age: 26 },
  { name: "Sebastián Torrico Flores", division: "masculino", categoryId: "mayor", age: 30 },
  { name: "Diego Camacho Ugarte", division: "masculino", categoryId: "juvenil", age: 18 },
  { name: "Joaquín Mendoza Aguilar", division: "masculino", categoryId: "master", age: 40 },
  { name: "Nicolás Herbas Quispe", division: "masculino", categoryId: "mayor", age: 28 },
  { name: "Andrés Siles Navia", division: "masculino", categoryId: "master", age: 47 },
  { name: "Tomás Rivero Gamarra", division: "masculino", categoryId: "mayor", age: 23, missSplit: "km1" },
  { name: "Gabriel Orellana Pinto", division: "masculino", categoryId: "juvenil", age: 15 },
  { name: "Martín Salinas Beltrán", division: "masculino", categoryId: "master", age: 55 },
  { name: "Emilio Vidaurre Chávez", division: "masculino", categoryId: "mayor", age: 34 },
  { name: "Lucas Iriarte Mamani", division: "masculino", categoryId: "mayor", age: 25 },
  { name: "Felipe Crespo Ayala", division: "masculino", categoryId: "master", age: 39 },
  { name: "José Luis Jiménez", division: "masculino", categoryId: "mayor", age: 32, status: "DQ" },
  { name: "Rodrigo Escóbar Luna", division: "masculino", categoryId: "juvenil", age: 19, status: "DNF" },
  { name: "Ignacio Balderrama Paz", division: "masculino", categoryId: "mayor", age: 29 },
  { name: "Álvaro Prado Sejas", division: "masculino", categoryId: "master", age: 43 },
  { name: "Javier Ledezma Orosco", division: "masculino", categoryId: "mayor", age: 21 },
];

const KIDS: Runner[] = [
  { name: "Emma Rodríguez Soliz", division: "femenino", categoryId: "ninos", age: 9 },
  { name: "Mía Arnez Cuéllar", division: "femenino", categoryId: "ninos", age: 8 },
  { name: "Renata Galarza Vaca", division: "femenino", categoryId: "ninos", age: 10 },
  { name: "Julia Pereira Moscoso", division: "femenino", categoryId: "ninos", age: 7 },
  { name: "Thiago Cabrera Lazo", division: "masculino", categoryId: "ninos", age: 10 },
  { name: "Santiago Medrano Tapia", division: "masculino", categoryId: "ninos", age: 9 },
  { name: "Benjamín Úzqueda Oña", division: "masculino", categoryId: "ninos", age: 8 },
  { name: "Leonardo Roca Suárez", division: "masculino", categoryId: "ninos", age: 10, status: "DNF" },
  { name: "Samuel Choque Vela", division: "masculino", categoryId: "ninos", age: 6 },
  { name: "Adrián Fuentes Iturri", division: "masculino", categoryId: "ninos", age: 9 },
];

function clockAt(start: string, elapsedMs: number): string {
  const [h, m, s] = start.split(":").map(Number) as [number, number, number];
  const t = h * 3600 + m * 60 + s + Math.round(elapsedMs / 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(t / 3600) % 24)}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
}

function build(race: RaceConfig, runners: Runner[], firstBib: number, start: string, range: [number, number]): CanonicalEntry[] {
  const points = SPLITS[race.raceId] ?? [];
  return runners.map((r, i) => {
    const status = r.status ?? "FINISHED";
    const gun = status === "FINISHED" ? between(range[0], range[1]) * 1000 : null;
    const chip = gun != null ? gun - between(2, 40) * 1000 : null;
    // Splits: proportional to distance with a little variation. DNF runners stop after the first point.
    const splits: SplitResult[] = points.map((p, k) => {
      const reached = status === "FINISHED" || (status === "DNF" && k === 0) || status === "DQ";
      const base = gun ?? between(range[0], range[1]) * 1000;
      const elapsed = reached && r.missSplit !== p.id ? Math.round((base * p.distanceMeters) / race.distanceMeters * (0.96 + rand() * 0.06)) : null;
      return { id: p.id, elapsedMs: elapsed, clock: elapsed != null ? clockAt(start, elapsed) : null, rank: null };
    });
    const bib = String(firstBib + i);
    return {
      entryId: `${race.raceId}-smp${bib.padStart(3, "0")}`,
      raceId: race.raceId,
      bibNumber: bib,
      fullName: r.name,
      firstName: r.name.split(" ")[0]!,
      lastName: r.name.split(" ").slice(1).join(" "),
      competitionDivision: r.division,
      categoryId: r.categoryId,
      categorySourceLabel: null,
      ageOnRaceDay: r.age,
      club: null,
      resultStatus: status,
      identityStatus: "verified",
      gunTimeMs: gun,
      chipTimeMs: chip,
      officialTimeMs: gun,
      penaltyTimeMs: null,
      suppliedPosition: null,
      sourceReference: { sourceId: "sample", file: "sample", sheet: "sample", row: i + 2 },
      reviewNotes: [],
      splits,
      updatedAt: "2026-11-29T12:00:00Z",
    };
  });
}

/** Place at each split among the runners with a reading there. */
function rankSplits(entries: CanonicalEntry[], points: SplitPoint[]) {
  for (const p of points) {
    const read = entries
      .map((e) => ({ e, s: e.splits!.find((x) => x.id === p.id)! }))
      .filter((x) => x.s.elapsedMs != null)
      .sort((a, b) => a.s.elapsedMs! - b.s.elapsedMs!);
    read.forEach((x, i) => (x.s.rank = i + 1));
  }
}

function main() {
  // Time-based ranking for the fixture (the real 5K uses the official order).
  const configs: RaceConfig[] = RACES.map((r) => ({ ...r, resultsAvailable: true, rankingBasis: "gun" }));
  const five = configs.find((r) => r.raceId === "5k")!;
  const kids = configs.find((r) => r.raceId === "1.5k")!;
  const entries = [...build(five, FIVE_K, 11, START, [17 * 60 + 40, 44 * 60]), ...build(kids, KIDS, 501, START_15K, [6 * 60 + 30, 13 * 60])];
  rankSplits(entries.filter((e) => e.raceId === "5k"), SPLITS["5k"]!);
  rankSplits(entries.filter((e) => e.raceId === "1.5k"), SPLITS["1.5k"]!);

  const awards: ReturnType<typeof computeAwards>["groups"] = [];
  const ranked = configs.flatMap((race) => {
    const r = rankRace(entries, race);
    const a = computeAwards(r, race);
    for (const e of r) e.derived.confirmedAwards = a.byEntry.get(e.entryId) ?? [];
    awards.push(...a.groups);
    return r;
  });

  const dataset = buildPublicDataset({
    ranked,
    awards,
    races: configs.map((c) => ({
      raceId: c.raceId,
      sourceRows: 0,
      imported: 0,
      identified: 0,
      unidentified: 0,
      finishers: 0,
      unknownStatus: 0,
      startTimeLocal: c.raceId === "5k" ? START : START_15K,
    })) as never,
    checksums: { sample: "fictitious" },
    generatedAt: "2026-11-29T12:00:00.000Z",
    raceConfigs: configs,
    splitPoints: SPLITS,
  });
  const out = PublicDataset.parse({ ...dataset, sample: true });
  writeJson(path.join(ROOT, "data/sample/results.json"), out);
  console.log(`Sample dataset: ${out.entries.length} runners (fictitious) → data/sample/results.json`);
}

main();
