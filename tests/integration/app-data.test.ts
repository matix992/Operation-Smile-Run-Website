import { describe, expect, it } from "vitest";
import { PRIVACY } from "@/config/event";
import { facetCounts, getEntry, getAwardGroups, getProfileEntries, pageOf, parseResultsQuery, queryResults, resultsHref, searchIndex, topFinishers } from "@/lib/data/results";
import { checkFormToken, ContactRequest, formToken, rateLimited, sanitize } from "@/lib/contact/contact";
import { containsWord, isInitialsOnly, restrictedSurnames } from "@/tests/fixtures/restricted-names";

describe("published dataset access", () => {
  it("returns the top five in official order", () => {
    expect(topFinishers("5k", 5).map((e) => e.overallRank)).toEqual([1, 2, 3, 4, 5]);
  });

  it("filters, paginates and keeps ranks unchanged when sorting", () => {
    const q = parseResultsQuery({ distancia: "5k", genero: "femenino", categoria: "mayores", page: "1" });
    const r = queryResults(q);
    expect(r.total).toBe(35);
    expect(r.rows.every((e) => e.division === "femenino" && e.categoryId === "mayor")).toBe(true);
    const byName = queryResults({ ...q, sort: "nombre" });
    const e = byName.rows[0]!;
    expect(getEntry(e.entryId)!.overallRank).toBe(e.overallRank);
    const page2 = queryResults(parseResultsQuery({ distancia: "5k", por: "25", page: "2" }));
    expect(page2).toMatchObject({ from: 26, to: 50, pages: 6 });
  });

  it("builds shareable URLs that round-trip through the parser", () => {
    const q = parseResultsQuery({ distancia: "5k", genero: "masculino", categoria: "master", q: "pinto", page: "1" });
    const url = new URL(resultsHref(q), "http://x");
    expect(parseResultsQuery(Object.fromEntries(url.searchParams))).toEqual(q);
    expect(url.search).toContain("categoria=master");
  });

  it("ignores invalid parameters instead of failing", () => {
    const q = parseResultsQuery({ distancia: "42k", genero: "x", categoria: "y", page: "-3", por: "7", orden: "drop" });
    expect(q).toMatchObject({ raceId: "5k", division: null, categoryId: null, page: 1, perPage: 50, sort: "puesto" });
  });

  it("reports facet counts for the filters", () => {
    const f = facetCounts(parseResultsQuery({ distancia: "5k" }));
    expect(f.division).toMatchObject({ femenino: 73, masculino: 71, all: 146 });
  });

  it("links a ranking card to the page where the athlete appears", () => {
    const e = topFinishers("5k", 146).find((x) => x.overallRank === 120)!;
    expect(pageOf(e, {})).toBe(3);
  });

  it("search index only contains privacy-filtered display names", () => {
    const idx = searchIndex();
    expect(idx).toHaveLength(getProfileEntries().length);
    expect(idx.find((r) => r.b === "275")!.n).toBe("Jhoel G. B.");
    // Full surnames of restricted (Juvenil) athletes never reach the client index
    // (real surnames are read from the private records when present; never committed).
    const json = JSON.stringify(idx);
    for (const s of restrictedSurnames()) expect(containsWord(json, s), "apellido de un menor en el índice").toBe(false);
    for (const e of getProfileEntries().filter((x) => x.visibility === "restricted")) expect(isInitialsOnly(e.displayName!)).toBe(true);
  });

  it("only issues certificates to finishers allowed by the privacy policy", () => {
    for (const e of getProfileEntries()) {
      if (!e.certificateAvailable) continue;
      expect(e.status).toBe("FINISHED");
      if (e.visibility === "restricted") {
        expect(PRIVACY.minorsExportsWithInitials).toBe(true);
        expect(isInitialsOnly(e.displayName ?? "")).toBe(true);
      } else {
        expect(e.visibility).toBe("public");
      }
    }
    expect(getAwardGroups("5k").every((g) => g.podium.length === 3)).toBe(true);
  });
});

describe("contact requests", () => {
  const valid = { tipo: "correccion", nombre: "Ana", email: "ana@example.com", mensaje: "Mi tiempo no es correcto, por favor revisar.", correccion: "tiempo", privacidad: "si" };
  it("validates and sanitizes input", () => {
    expect(ContactRequest.safeParse(valid).success).toBe(true);
    expect(ContactRequest.safeParse({ ...valid, correccion: undefined }).success).toBe(false);
    expect(ContactRequest.safeParse({ ...valid, email: "no" }).success).toBe(false);
    expect(ContactRequest.safeParse({ ...valid, privacidad: "" }).success).toBe(false);
    expect(sanitize("ho\u0000la\u0007 ")).toBe("hola");
  });
  it("rejects instant (bot) submissions and forged tokens", () => {
    const now = Date.now();
    expect(checkFormToken(formToken(now), now + 500)).toBe("too-fast");
    expect(checkFormToken(formToken(now), now + 5000)).toBe("ok");
    expect(checkFormToken(`${now}.deadbeefdeadbeefdeadbeef`, now + 5000)).toBe("invalid");
  });
  it("rate limits repeated requests", () => {
    const key = "test-" + Math.random();
    const results = Array.from({ length: 6 }, () => rateLimited(key, 5));
    expect(results).toEqual([false, false, false, false, false, true]);
  });
});
