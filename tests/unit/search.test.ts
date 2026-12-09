import { describe, expect, it } from "vitest";
import { parseQuery, searchRecords, type SearchRecord } from "@/lib/search/search";

const rec = (id: string, n: string, b: string, p: number): SearchRecord => ({ id, n, b, r: "5K", c: "", t: null, p });
const RECORDS = [
  rec("a", "José Andrés Jiménez Contreras", "256", 52),
  rec("b", "Jose Antonio Zabalaga Vaca", "254", 84),
  rec("c", "Mauricio De La Rosa Duran", "117", 72),
  rec("d", "María Beatriz Salvatierra Núñez", "980", 77), // fictitious
  rec("e", "Mauricio Zapata", "120", 22),
  rec("f", "Ana Frias Rivero", "25", 129),
];

describe("athlete search", () => {
  it("is accent and case insensitive", () => {
    expect(searchRecords(RECORDS, "jose").map((r) => r.id)).toEqual(["a", "b"]);
    expect(searchRecords(RECORDS, "JOSÉ").map((r) => r.id)).toEqual(["a", "b"]);
    expect(searchRecords(RECORDS, "maria").map((r) => r.id)).toEqual(["d"]);
  });
  it("matches multiple fragments in any order and compound surnames", () => {
    expect(searchRecords(RECORDS, "jimenez jose").map((r) => r.id)).toEqual(["a"]);
    expect(searchRecords(RECORDS, "de la rosa").map((r) => r.id)).toEqual(["c"]);
    expect(searchRecords(RECORDS, "  mauricio   zap ").map((r) => r.id)).toEqual(["e"]);
  });
  it("finds partial names inside words", () => {
    expect(searchRecords(RECORDS, "salva").map((r) => r.id)).toEqual(["d"]);
  });
  it("puts an exact bib first and ignores leading zeros", () => {
    expect(searchRecords(RECORDS, "25")[0]!.id).toBe("f");
    expect(searchRecords(RECORDS, "0025")[0]!.id).toBe("f");
    expect(searchRecords(RECORDS, "#256")[0]!.id).toBe("a");
    expect(parseQuery("007").bib).toBe("7");
  });
  it("ranks duplicate first names by overall position", () => {
    expect(searchRecords(RECORDS, "mauricio").map((r) => r.id)).toEqual(["e", "c"]);
  });
  it("returns nothing for empty or unmatched queries", () => {
    expect(searchRecords(RECORDS, "   ")).toEqual([]);
    expect(searchRecords(RECORDS, "zzz")).toEqual([]);
  });
});
