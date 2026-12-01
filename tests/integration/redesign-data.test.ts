import { describe, expect, it } from "vitest";
import sample from "@/data/sample/results.json";
import { divisionFromSlug, RACES } from "@/config/event";
import { color } from "@/lib/brand/tokens";
import { bibDisplay, divisionSlug } from "@/lib/data/labels";
import { finishClock, getEntriesByBib, getEntry, parseResultsQuery, raceCounts, resultsHref } from "@/lib/data/results";
import { rowStatus, toRow } from "@/lib/data/view";
import { PublicDataset } from "@/schemas";

describe("glossary URLs (Damas/Varones, Mayor)", () => {
  it("accepts the glossary slugs and the legacy ones", () => {
    expect(divisionFromSlug("damas")).toBe("femenino");
    expect(divisionFromSlug("varones")).toBe("masculino");
    expect(divisionFromSlug("femenino")).toBe("femenino");
    expect(divisionFromSlug("x")).toBeNull();
    const q = parseResultsQuery({ distancia: "5k", genero: "damas", categoria: "mayor" });
    expect(q).toMatchObject({ division: "femenino", categoryId: "mayor" });
    expect(parseResultsQuery({ genero: "femenino", categoria: "mayores" })).toMatchObject({ division: "femenino", categoryId: "mayor" });
  });

  it("writes glossary slugs back to the URL", () => {
    expect(divisionSlug("masculino")).toBe("varones");
    expect(resultsHref({ raceId: "5k", division: "femenino", categoryId: "mayor" })).toBe("/resultados?distancia=5k&genero=damas&categoria=mayor");
  });

  it("ignores a split that the race does not have", () => {
    expect(parseResultsQuery({ distancia: "5k", parcial: "km2-5" }).split).toBeNull();
  });
});

describe("runner lookup and view model", () => {
  it("finds a runner by bib, ignoring leading zeros and #", () => {
    const [e] = getEntriesByBib("#0137");
    expect(e?.displayName).toBe("Mikaela Prado");
    expect(getEntriesByBib("99999")).toEqual([]);
  });

  it("computes the finish clock from the recorded start and the official time", () => {
    const e = getEntriesByBib("137")[0]!;
    expect(finishClock(e)).toBe("07:28");
  });

  it("maps statuses to the glossary chips and pads bibs like the dorsal", () => {
    const e = getEntry(getEntriesByBib("137")[0]!.entryId)!;
    expect(rowStatus(e)).toBe("OK");
    expect(rowStatus({ ...e, status: "DQ" })).toBe("DSQ");
    expect(rowStatus({ ...e, status: "DNF" })).toBe("DNF");
    expect(toRow(e)).toMatchObject({ name: "Mikaela Prado", meta: "Mayor · Damas", time: "21:44", pace: "4:21" });
    expect(bibDisplay("26")).toBe("026");
  });

  it("counts starters and finishers for the RaceCard", () => {
    expect(raceCounts("5k")).toEqual({ started: 146, finished: 146 });
  });
});

describe("sample fixture", () => {
  const data = PublicDataset.parse(sample);

  it("is valid, flagged as sample and covers the UI states", () => {
    expect(data.sample).toBe(true);
    expect(data.entries.length).toBe(40);
    const statuses = new Set(data.entries.map((e) => e.status));
    for (const s of ["FINISHED", "DNF", "DQ", "DNS"]) expect(statuses.has(s as never)).toBe(true);
    expect(data.races.find((r) => r.raceId === "1.5k")?.resultsAvailable).toBe(true);
    expect(data.races.find((r) => r.raceId === "5k")?.splitPoints?.length).toBe(3);
  });

  it("restricts minors (Juvenil, Niños) to initials", () => {
    for (const e of data.entries.filter((e) => e.categoryId === "juvenil" || e.categoryId === "ninos")) {
      expect(e.visibility).toBe("restricted");
      expect(e.certificateAvailable).toBe(false);
      expect(e.displayName).toMatch(/^\S+( [A-ZÁÉÍÓÚÑ]\.)+$/);
    }
  });

  it("applies the no-double-award rule", () => {
    const general = new Set(data.awards.filter((g) => g.kind === "division").flatMap((g) => g.podium.map((p) => p.entryId)));
    const category = data.awards.filter((g) => g.kind === "category").flatMap((g) => g.podium.map((p) => p.entryId));
    expect(category.some((id) => general.has(id))).toBe(false);
  });
});

describe("config and tokens", () => {
  it("awards follow the no-double-award rule in every race", () => {
    expect(RACES.every((r) => r.awards.allowMultipleAwards === false)).toBe(true);
  });

  it("reads palette values from tokens.json", () => {
    expect(color("oliva-profundo")).toMatch(/^#[0-9a-f]{6}$/i);
    expect(() => color("nope" as never)).toThrow();
  });
});
