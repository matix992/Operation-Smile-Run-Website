import { describe, expect, it } from "vitest";
import {
  averageSpeedKmh,
  excelDurationToMs,
  excelTimeOfDay,
  formatDuration,
  formatPace,
  paceSecondsPerKm,
  parseDurationString,
} from "@/lib/formatting/time";
import { cleanName, csvCell, foldText, normalizeBib, restrictedDisplayName } from "@/lib/formatting/text";

describe("time parsing", () => {
  it("converts Excel durations to integer ms without losing precision", () => {
    expect(excelDurationToMs(1.3363032407407383e-2)).toEqual({ ok: true, ms: 1_154_566 });
    expect(excelDurationToMs(0.0124537037037037)).toEqual({ ok: true, ms: 1_076_000 });
  });
  it("rejects zero, negative and >= 24h values", () => {
    expect(excelDurationToMs(0).ok).toBe(false);
    expect(excelDurationToMs(-0.01).ok).toBe(false);
    expect(excelDurationToMs(1.2).ok).toBe(false);
  });
  it("parses MM:SS, H:MM:SS and fractional seconds", () => {
    expect(parseDurationString("25:00")).toEqual({ ok: true, ms: 1_500_000 });
    expect(parseDurationString("1:02:03")).toEqual({ ok: true, ms: 3_723_000 });
    expect(parseDurationString("17:09.566")).toEqual({ ok: true, ms: 1_029_566 });
    expect(parseDurationString("17:09,5")).toEqual({ ok: true, ms: 1_029_500 });
  });
  it("refuses ambiguous or invalid strings instead of guessing", () => {
    expect(parseDurationString("25").ok).toBe(false);
    expect(parseDurationString("12:75").ok).toBe(false);
    expect(parseDurationString("abc").ok).toBe(false);
    expect(parseDurationString("00:00").ok).toBe(false);
  });
  it("reads time-of-day separately from durations (no timezone shift)", () => {
    expect(excelTimeOfDay(0.2965740740740741)).toBe("07:07:04");
  });
});

describe("time formatting", () => {
  it("rounds to the nearest second only for display", () => {
    expect(formatDuration(1_154_566)).toBe("19:15");
    expect(formatDuration(1_154_499)).toBe("19:14");
    expect(formatDuration(3_723_000)).toBe("1:02:03");
    expect(formatDuration(1_029_566, { decimals: 3 })).toBe("17:09,566");
    expect(formatDuration(null)).toBe("—");
  });
  it("computes pace and speed: 5K in 25:00 = 5:00/km and 12 km/h", () => {
    expect(paceSecondsPerKm(1_500_000, 5000)).toBe(300);
    expect(formatPace(paceSecondsPerKm(1_500_000, 5000))).toBe("5:00");
    expect(averageSpeedKmh(1_500_000, 5000)).toBeCloseTo(12, 10);
    expect(paceSecondsPerKm(null, 5000)).toBeNull();
  });
});

describe("text normalization", () => {
  it("folds accents and case", () => {
    expect(foldText("  José   ÑUÑEZ ")).toBe("jose nunez");
  });
  it("cleans names but preserves original spelling", () => {
    expect(cleanName("  Mauricio  De La Rosa Duran ")).toBe("Mauricio De La Rosa Duran");
    expect(cleanName("Corina Málaga ")).toBe("Corina Málaga");
  });
  it("normalizes bibs with leading zeros", () => {
    expect(normalizeBib("0042")).toBe("42");
    expect(normalizeBib(275)).toBe("275");
    expect(normalizeBib("0")).toBeNull();
    expect(normalizeBib("A12")).toBeNull();
  });
  it("abbreviates restricted names to first name + initials", () => {
    expect(restrictedDisplayName("Juana Isabel Albornoz Chao")).toBe("Juana I. A. C.");
    expect(restrictedDisplayName("Álvaro Aruquipa")).toBe("Álvaro A.");
  });
  it("neutralizes CSV formula injection and escapes separators", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell('a;b"c')).toBe('"a;b""c"');
    expect(csvCell(null)).toBe("");
  });
});
