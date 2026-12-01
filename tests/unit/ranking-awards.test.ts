import { describe, expect, it } from "vitest";
import { getRaceConfig, type RaceConfig } from "@/config/event";
import { rankRace, orderInversions } from "@/lib/ranking/engine";
import { computeAwards } from "@/lib/awards/engine";
import { validateSplits, segmentsOf } from "@/lib/validation/splits";
import { entry } from "../fixtures/factory";

const base = getRaceConfig("5k")!;
const gunRace: RaceConfig = { ...base, rankingBasis: "gun", awards: { ...base.awards, allowMultipleAwards: true } };

describe("ranking engine", () => {
  it("ranks overall, division and category separately by integer ms", () => {
    const es = [
      entry({ bib: "1", gunTimeMs: 1_200_000, officialTimeMs: 1_200_000, competitionDivision: "masculino", categoryId: "juvenil" }),
      entry({ bib: "2", gunTimeMs: 1_100_000, officialTimeMs: 1_100_000, competitionDivision: "femenino", categoryId: "mayor" }),
      entry({ bib: "3", gunTimeMs: 1_300_000, officialTimeMs: 1_300_000, competitionDivision: "femenino", categoryId: "master" }),
      entry({ bib: "4", gunTimeMs: 1_250_000, officialTimeMs: 1_250_000, competitionDivision: "femenino", categoryId: "mayor" }),
    ];
    const r = new Map(rankRace(es, gunRace).map((e) => [e.bibNumber, e.derived]));
    expect(r.get("2")).toMatchObject({ overallRank: 1, overallRankPopulation: 4, divisionRank: 1, divisionRankPopulation: 3, categoryRank: 1, categoryRankPopulation: 2 });
    expect(r.get("4")).toMatchObject({ overallRank: 3, divisionRank: 2, categoryRank: 2 });
    expect(r.get("1")).toMatchObject({ overallRank: 2, divisionRank: 1, divisionRankPopulation: 1, categoryRank: 1 });
    expect(r.get("2")!.paceSecondsPerKm).toBe(220);
  });

  it("gives identical times the same rank and skips the next (1, 2, 2, 4)", () => {
    const es = ["1", "2", "3", "4"].map((bib, i) =>
      entry({ bib, gunTimeMs: [1_000_000, 1_100_000, 1_100_000, 1_200_000][i]!, officialTimeMs: [1_000_000, 1_100_000, 1_100_000, 1_200_000][i]! }),
    );
    expect(rankRace(es, gunRace).map((e) => e.derived.overallRank)).toEqual([1, 2, 2, 4]);
  });

  it("never uses rounded values: 1 ms apart is not a tie", () => {
    const es = [entry({ bib: "1", gunTimeMs: 1_100_001, officialTimeMs: 1_100_001 }), entry({ bib: "2", gunTimeMs: 1_100_000, officialTimeMs: 1_100_000 })];
    const r = rankRace(es, gunRace);
    expect(r.find((e) => e.bibNumber === "2")!.derived.overallRank).toBe(1);
    expect(r.find((e) => e.bibNumber === "1")!.derived.overallRank).toBe(2);
  });

  it("excludes DQ, DNF, DNS and UNKNOWN from rankings", () => {
    const es = [
      entry({ bib: "1", gunTimeMs: 900_000, officialTimeMs: 900_000, resultStatus: "DQ" }),
      entry({ bib: "2", gunTimeMs: 1_000_000, officialTimeMs: 1_000_000 }),
      entry({ bib: "3", officialTimeMs: null, gunTimeMs: null, resultStatus: "DNF" }),
      entry({ bib: "4", officialTimeMs: null, gunTimeMs: null, resultStatus: "UNKNOWN" }),
    ];
    const r = new Map(rankRace(es, gunRace).map((e) => [e.bibNumber, e.derived]));
    expect(r.get("1")!.overallRank).toBeNull();
    expect(r.get("2")).toMatchObject({ overallRank: 1, overallRankPopulation: 1 });
    expect(r.get("3")!.overallRank).toBeNull();
    expect(r.get("4")!.overallRank).toBeNull();
  });

  it("preserves the supplied official order and derives sub-ranks from it", () => {
    const es = [
      entry({ bib: "10", suppliedPosition: 1, officialTimeMs: 1_010_000, gunTimeMs: 1_010_000 }),
      entry({ bib: "11", suppliedPosition: 2, officialTimeMs: 1_000_000, gunTimeMs: 1_000_000 }),
    ];
    const r = rankRace(es, base);
    expect(r.map((e) => [e.bibNumber, e.derived.overallRank, e.derived.divisionRank])).toEqual([
      ["10", 1, 1],
      ["11", 2, 2],
    ]);
    expect(orderInversions(es, "gunTimeMs")).toHaveLength(1);
  });

  it("never ranks different races together", () => {
    const es = [entry({ bib: "1", raceId: "1.5k", gunTimeMs: 400_000, officialTimeMs: 400_000 }), entry({ bib: "2", gunTimeMs: 1_000_000, officialTimeMs: 1_000_000 })];
    const r = rankRace(es, gunRace);
    expect(r).toHaveLength(1);
    expect(r[0]!.derived.overallRank).toBe(1);
  });
});

describe("awards engine", () => {
  const field = () => [
    entry({ bib: "1", gunTimeMs: 1_000_000, officialTimeMs: 1_000_000, categoryId: "mayor" }),
    entry({ bib: "2", gunTimeMs: 1_010_000, officialTimeMs: 1_010_000, categoryId: "mayor" }),
    entry({ bib: "3", gunTimeMs: 1_020_000, officialTimeMs: 1_020_000, categoryId: "mayor" }),
    entry({ bib: "4", gunTimeMs: 1_030_000, officialTimeMs: 1_030_000, categoryId: "mayor" }),
    entry({ bib: "5", gunTimeMs: 1_040_000, officialTimeMs: 1_040_000, categoryId: "master" }),
  ];

  it("allows double awards when the rules do not exclude them", () => {
    const { groups, byEntry } = computeAwards(rankRace(field(), gunRace), gunRace);
    const general = groups.find((g) => g.groupId === "5k:general:femenino")!;
    const mayor = groups.find((g) => g.groupId === "5k:mayor:femenino")!;
    expect(general.podium.map((p) => p.position)).toEqual([1, 2, 3]);
    expect(mayor.podium).toHaveLength(3);
    expect([...byEntry.values()].some((a) => a.length === 2)).toBe(true);
  });

  it("moves the next athlete up when double awards are not allowed", () => {
    const race: RaceConfig = { ...gunRace, awards: { ...gunRace.awards, allowMultipleAwards: false } };
    const { groups } = computeAwards(rankRace(field(), race), race);
    const mayor = groups.find((g) => g.groupId === "5k:mayor:femenino")!;
    expect(mayor.podium).toHaveLength(1);
    expect(mayor.podium[0]!.position).toBe(1);
    // Bib 5 (5th overall) did not win a general award, so keeps the Master podium.
    const master = groups.find((g) => g.groupId === "5k:master:femenino")!;
    expect(master.podium[0]!.position).toBe(1);
    expect(master.podium).toHaveLength(1);
  });

  it("includes every athlete tied at the podium boundary", () => {
    const es = field();
    es[3]!.gunTimeMs = es[3]!.officialTimeMs = 1_020_000; // ties with 3rd
    const { groups } = computeAwards(rankRace(es, gunRace), gunRace);
    const mayor = groups.find((g) => g.groupId === "5k:mayor:femenino")!;
    expect(mayor.podium.map((p) => p.position)).toEqual([1, 2, 3, 3]);
  });

  it("never places unidentified or disqualified athletes on a podium", () => {
    const es = field();
    es[0]!.resultStatus = "DQ";
    es[1]!.identityStatus = "unmatched";
    const { groups } = computeAwards(rankRace(es, gunRace), gunRace);
    const ids = groups.flatMap((g) => g.podium.map((p) => p.entryId));
    expect(ids).not.toContain(es[0]!.entryId);
    expect(ids).not.toContain(es[1]!.entryId);
  });
});

describe("split validation", () => {
  it("accepts consistent splits and derives segments", () => {
    const s = [
      { checkpointId: "km3", distanceMeters: 3000, elapsedTimeMs: 600_000 },
      { checkpointId: "meta", distanceMeters: 5000, elapsedTimeMs: 1_000_000 },
    ];
    expect(validateSplits(s, 1_000_000, 5000)).toEqual([]);
    expect(segmentsOf(s)[1]).toMatchObject({ segmentTimeMs: 400_000, segmentPaceSecondsPerKm: 200 });
  });
  it("flags out-of-order times and splits beyond the final time", () => {
    const s = [
      { checkpointId: "a", distanceMeters: 2000, elapsedTimeMs: 700_000 },
      { checkpointId: "b", distanceMeters: 3000, elapsedTimeMs: 650_000 },
      { checkpointId: "c", distanceMeters: 4000, elapsedTimeMs: 1_200_000 },
    ];
    const problems = validateSplits(s, 1_000_000, 5000).map((p) => `${p.checkpointId}:${p.problem}`);
    expect(problems).toContain("b:time-order");
    expect(problems).toContain("c:exceeds-final");
  });
});
