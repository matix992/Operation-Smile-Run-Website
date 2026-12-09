/**
 * Export model: eligibility, podium classification, formatting, privacy and
 * file names. Synthetic fixtures only (tests/fixtures/exports.ts).
 */
import { describe, expect, it } from "vitest";
import { PRIVACY } from "@/config/event";
import {
  bibPrinted,
  EXPORT_TEMPLATE_VERSION,
  exportFilename,
  formatKm,
  formatKmFixed,
  INELIGIBLE_MESSAGE,
  ParticipantExportData,
  resolveExport,
  type ExportResolution,
} from "@/lib/exports/model";
import { finishClockFrom } from "@/lib/formatting/dates";
import { awardGroup, ctx, podiumEntry, publicEntry, race } from "../fixtures/exports";

function ok(r: ExportResolution) {
  if (!r.eligible) throw new Error(`not eligible: ${r.reason} ${r.detail ?? ""}`);
  return r.data;
}

describe("export data from a published result", () => {
  it("A: a regular finisher gets the participation variant with the site's values", () => {
    const d = ok(resolveExport(publicEntry(), ctx()));
    expect(d).toMatchObject({
      bibNumber: "132",
      bibPrinted: "132",
      publicDisplayName: "María F. R.",
      fullName: "María F. R.",
      genderLabel: "Damas",
      categoryLabel: "Mayor Damas",
      distanceLabel: "5 km",
      distanceKmFixed: "5,0",
      officialTimeFormatted: "27:41",
      paceFormatted: "5:32",
      overallRank: 58,
      overallParticipantCount: 146,
      genderRank: 12,
      genderParticipantCount: 75,
      categoryRank: 9,
      categoryParticipantCount: 31,
      isPodiumWinner: false,
      podiumPosition: null,
      podium: null,
      resultsStatus: "provisional",
      templateVersion: EXPORT_TEMPLATE_VERSION,
      eventDateDisplay: "29 · 11 · 2026",
    });
    // 07:07:19 + 27:41 gun time = 07:35:00 (America/La_Paz wall clock, no time zone maths).
    expect(d.finishTimeFormatted).toBe("07:35");
    expect(d.fingerprint).toMatch(/^[0-9a-f]{8}$/);
  });

  it.each([1, 2, 3] as const)("B–D: a category podium %i° gets the podium variant", (pos) => {
    const { e, g } = podiumEntry("5k:mayor:femenino", pos, "Mayor Damas", { categoryRank: pos });
    const d = ok(resolveExport(e, ctx({ awardGroups: [g] })));
    expect(d.isPodiumWinner).toBe(true);
    expect(d.podiumPosition).toBe(pos);
    expect(d.podium).toMatchObject({ position: pos, kind: "category", label: "Mayor Damas" });
    expect(exportFilename(d, "certificado", "pdf")).toBe(`Certificado_Podio_${pos}_OPSRUN26_Dorsal-132.pdf`);
    expect(exportFilename(d, "historia", "png")).toBe(`Historia_Podio_${pos}_OPSRUN26_Dorsal-132.png`);
  });

  it("E: a general (gender) podium is classified as general", () => {
    const { e, g } = podiumEntry("5k:general:masculino", 1, "General Varones", { division: "masculino", bib: "275", overallRank: 1, divisionRank: 1, divisionRankPopulation: 71 });
    const d = ok(resolveExport(e, ctx({ awardGroups: [g] })));
    expect(d.podium).toMatchObject({ position: 1, kind: "general" });
    expect(exportFilename(d, "certificado", "pdf")).toBe("Certificado_Podio_1_OPSRUN26_Dorsal-275.pdf");
  });

  it("uses the published awards, not ranks: 3rd in category without an award is not a podium", () => {
    // Category rank 3, but the award went elsewhere (no double award): no podium badge.
    const e = publicEntry({ categoryRank: 3, awards: [] });
    expect(ok(resolveExport(e, ctx())).isPodiumWinner).toBe(false);
    // Overall 2nd alone never makes a category podium.
    expect(ok(resolveExport(publicEntry({ overallRank: 2 }), ctx())).podium).toBeNull();
  });

  it("ignores withheld podiums, positions beyond 3 and awards missing from their group", () => {
    const { e, g } = podiumEntry("5k:mayor:femenino", 1, "Mayor Damas");
    expect(ok(resolveExport(e, ctx({ awardGroups: [{ ...g, withheldReason: "en revisión" }] }))).podium).toBeNull();
    const fourth = podiumEntry("5k:mayor:femenino", 4, "Mayor Damas");
    expect(ok(resolveExport(fourth.e, ctx({ awardGroups: [fourth.g] }))).podium).toBeNull();
    expect(ok(resolveExport(e, ctx({ awardGroups: [] }))).podium).toBeNull();
  });

  it("keeps ties as published (two runners can share a podium place)", () => {
    const a = podiumEntry("5k:mayor:femenino", 2, "Mayor Damas");
    const b = publicEntry({ awards: [{ groupId: "5k:mayor:femenino", label: "Mayor Damas", position: 2 }] });
    const g = awardGroup({ groupId: "5k:mayor:femenino", label: "Mayor Damas", podium: [{ position: 2, entryId: a.e.entryId }, { position: 2, entryId: b.entryId }] });
    expect(ok(resolveExport(a.e, ctx({ awardGroups: [g] }))).podiumPosition).toBe(2);
    expect(ok(resolveExport(b, ctx({ awardGroups: [g] }))).podiumPosition).toBe(2);
  });

  it("is confirmed only when the results are official and the podium is confirmed", () => {
    const { e, g } = podiumEntry("5k:mayor:femenino", 1, "Mayor Damas");
    expect(ok(resolveExport(e, ctx({ awardGroups: [g], publicationStatus: "official" }))).resultsStatus).toBe("provisional");
    expect(ok(resolveExport(e, ctx({ awardGroups: [{ ...g, status: "confirmed" }], publicationStatus: "official" }))).resultsStatus).toBe("confirmed");
    expect(ok(resolveExport(publicEntry(), ctx({ publicationStatus: "official" }))).resultsStatus).toBe("confirmed");
    expect(ok(resolveExport(publicEntry(), ctx())).resultsStatus).toBe("provisional");
  });

  it("formats the 1.5K distance and pace on their own (never the 5K values)", () => {
    const e = publicEntry({ raceId: "1.5k", entryId: "1.5k-fx1", bib: "7", categoryId: "ninos", division: "masculino", officialTimeMs: 512_000, gunTimeMs: 512_000, paceSecondsPerKm: 341.3 });
    const d = ok(resolveExport(e, ctx({ race: race({ raceId: "1.5k", startTimeLocal: "08:00:00" }) })));
    expect(d).toMatchObject({ distanceId: "1.5k", distanceLabel: "1,5 km", distanceKmFixed: "1,5", distanceBib: "1.5K", bibPrinted: "007", paceFormatted: "5:41", officialTimeFormatted: "8:32", finishTimeFormatted: "08:08" });
    expect(exportFilename(d, "historia", "png")).toBe("Historia_OPSRUN26_Dorsal-7.png");
  });

  it("leaves the finish clock out when the start or gun time is missing (never a guess)", () => {
    expect(ok(resolveExport(publicEntry({ gunTimeMs: null }), ctx())).finishTimeFormatted).toBeNull();
    expect(ok(resolveExport(publicEntry(), ctx({ race: race({ startTimeLocal: null }) }))).finishTimeFormatted).toBeNull();
    expect(finishClockFrom("07:07:04", 17 * 60_000 + 56_000)).toBe("07:25");
    expect(finishClockFrom("23:59:00", 120_000)).toBe("00:01");
  });
});

describe("eligibility", () => {
  it.each([
    ["DNS", "dns"],
    ["DNF", "dnf"],
    ["DQ", "dq"],
    ["UNKNOWN", "pending"],
  ] as const)("%s → %s", (status, reason) => {
    const r = resolveExport(publicEntry({ status, officialTimeMs: null, overallRank: null }), ctx());
    expect(r).toMatchObject({ eligible: false, reason, message: INELIGIBLE_MESSAGE[reason] });
  });

  it("anonymous results get no personalised export", () => {
    expect(resolveExport(publicEntry({ visibility: "anonymous", displayName: null }), ctx())).toMatchObject({ eligible: false, reason: "anonymous" });
  });

  it("restricted (minor) results get no export unless the organizer enables initials-only exports", () => {
    const e = publicEntry({ visibility: "restricted", displayName: "Jhoel G. B.", certificateAvailable: false });
    expect(resolveExport(e, ctx())).toMatchObject({ eligible: false, reason: "restricted" });
    const allowed = { ...e, certificateAvailable: true };
    const d = ok(resolveExport(allowed, ctx({ privacy: { ...PRIVACY, minorsExportsWithInitials: true } })));
    expect(d.publicDisplayName).toBe("Jhoel G. B.");
    expect(d.fullName).toBeNull(); // never a full name for a restricted entry
  });

  it("respects the publish step's certificateAvailable flag", () => {
    expect(resolveExport(publicEntry({ certificateAvailable: false }), ctx())).toMatchObject({ eligible: false, reason: "pending" });
  });

  it("distances without published results are not exported", () => {
    expect(resolveExport(publicEntry(), ctx({ race: race({ resultsAvailable: false }) }))).toMatchObject({ eligible: false, reason: "results-unavailable" });
    expect(resolveExport(publicEntry(), ctx({ race: undefined }))).toMatchObject({ eligible: false, reason: "results-unavailable" });
  });

  it("incomplete or inconsistent results are held back, never printed with gaps", () => {
    expect(resolveExport(publicEntry({ paceSecondsPerKm: null }), ctx())).toMatchObject({ eligible: false, reason: "incomplete" });
    expect(resolveExport(publicEntry({ divisionRank: null }), ctx())).toMatchObject({ eligible: false, reason: "incomplete" });
    expect(resolveExport(publicEntry({ overallRank: 200 }), ctx())).toMatchObject({ eligible: false, reason: "incomplete" });
    expect(resolveExport(publicEntry({ categoryRank: 40 }), ctx())).toMatchObject({ eligible: false, reason: "incomplete" });
  });

  it("an entry without a category prints no category line", () => {
    const d = ok(resolveExport(publicEntry({ categoryId: null, categoryRank: null, categoryRankPopulation: null }), ctx()));
    expect(d.categoryLabel).toBeNull();
    expect(d.categoryRank).toBeNull();
  });
});

describe("snapshots and cache identity", () => {
  it("the fingerprint changes with any printed value and with the dataset version", () => {
    const a = ok(resolveExport(publicEntry({ entryId: "5k-same" }), ctx()));
    const same = ok(resolveExport(publicEntry({ entryId: "5k-same" }), ctx()));
    expect(same.fingerprint).toBe(a.fingerprint);
    for (const change of [{ officialTimeMs: 1_660_000 }, { overallRank: 57 }, { categoryId: "master" as const }, { displayName: "María F. S." }]) {
      expect(ok(resolveExport(publicEntry({ entryId: "5k-same", ...change }), ctx())).fingerprint).not.toBe(a.fingerprint);
    }
    expect(ok(resolveExport(publicEntry({ entryId: "5k-same" }), ctx({ datasetVersion: "v2" }))).fingerprint).not.toBe(a.fingerprint);
    expect(ok(resolveExport(publicEntry({ entryId: "5k-same" }), ctx({ publicationStatus: "official" }))).fingerprint).not.toBe(a.fingerprint);
  });

  it("the schema rejects contradictory data", () => {
    const d = ok(resolveExport(publicEntry(), ctx()));
    expect(ParticipantExportData.safeParse({ ...d, isPodiumWinner: true }).success).toBe(false);
    expect(ParticipantExportData.safeParse({ ...d, visibility: "restricted" }).success).toBe(false);
    expect(ParticipantExportData.safeParse({ ...d, genderRank: 80 }).success).toBe(false);
  });

  it("file names use only the bib, never the name", () => {
    const d = ok(resolveExport(publicEntry({ bib: "1048" }), ctx()));
    expect(exportFilename(d, "certificado", "pdf")).toBe("Certificado_OPSRUN26_Dorsal-1048.pdf");
    expect(exportFilename(d, "historia", "png")).toBe("Historia_OPSRUN26_Dorsal-1048.png");
  });
});

describe("formatting helpers", () => {
  it("distances and bibs", () => {
    expect(formatKm(5000)).toBe("5 km");
    expect(formatKm(1500)).toBe("1,5 km");
    expect(formatKmFixed(5000)).toBe("5,0");
    expect(formatKmFixed(1500)).toBe("1,5");
    expect(bibPrinted("7")).toBe("007");
    expect(bibPrinted("1048")).toBe("1048");
  });
});
