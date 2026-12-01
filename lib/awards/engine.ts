/**
 * Configurable awards engine. Consumes ranking-engine output only.
 *  - Division podiums (overall by Femenino / Masculino).
 *  - Category podiums (category x division, like the official source file).
 *  - Tied ranks at the podium boundary are all included.
 *  - With allowMultipleAwards = false, division podium winners are skipped in
 *    category podiums and the next eligible athlete moves up.
 *  - Unidentified finishers are never placed on a podium (they have no
 *    division/category) and DQ/DNF/DNS never rank.
 */
import { CATEGORIES, DIVISIONS, type RaceConfig } from "@/config/event";
import type { AwardGroup, AwardRef } from "@/schemas";
import type { RankedEntry } from "@/lib/ranking/engine";
import { categoryGroupKey } from "@/lib/ranking/engine";

export interface AwardsResult {
  groups: AwardGroup[];
  byEntry: Map<string, AwardRef[]>;
}

function podiumFrom(sorted: { entryId: string; rank: number }[], size: number) {
  const podium: { position: number; entryId: string }[] = [];
  for (const s of sorted) {
    if (s.rank > size) break;
    podium.push({ position: s.rank, entryId: s.entryId });
  }
  return podium;
}

export function computeAwards(ranked: RankedEntry[], race: RaceConfig): AwardsResult {
  const cfg = race.awards;
  const groups: AwardGroup[] = [];
  const byEntry = new Map<string, AwardRef[]>();
  const awarded = new Set<string>();
  const add = (g: AwardGroup) => {
    groups.push(g);
    for (const p of g.podium) {
      awarded.add(p.entryId);
      const list = byEntry.get(p.entryId) ?? [];
      list.push({ groupId: g.groupId, label: g.label, position: p.position });
      byEntry.set(p.entryId, list);
    }
  };

  const finishers = ranked.filter((e) => e.derived.overallRank != null && e.identityStatus === "verified");

  if (cfg.groups.includes("division")) {
    for (const d of DIVISIONS) {
      const members = finishers
        .filter((e) => e.competitionDivision === d.id && e.derived.divisionRank != null)
        .map((e) => ({ entryId: e.entryId, rank: e.derived.divisionRank! }))
        .sort((a, b) => a.rank - b.rank);
      if (members.length === 0) continue;
      add({
        groupId: `${race.raceId}:general:${d.id}`,
        raceId: race.raceId,
        kind: "division",
        label: `General ${d.label}`,
        division: d.id,
        categoryId: null,
        status: cfg.status,
        finishers: members.length,
        withheldReason: null,
        podium: podiumFrom(members, cfg.podiumSize),
      });
    }
  }

  if (cfg.groups.includes("category")) {
    for (const c of CATEGORIES.filter((c) => race.categories.includes(c.id))) {
      for (const d of DIVISIONS) {
        const key = `${c.id}:${d.id}`;
        let members = finishers
          .filter((e) => categoryGroupKey(e) === key && e.derived.categoryRank != null)
          .map((e) => ({ entryId: e.entryId, rank: e.derived.categoryRank! }))
          .sort((a, b) => a.rank - b.rank);
        const total = members.length;
        if (total === 0) continue;
        if (!cfg.allowMultipleAwards) {
          // Re-number the remaining athletes, preserving ties.
          const remaining = members.filter((m) => !awarded.has(m.entryId));
          let prevOriginal: number | null = null;
          let prevNew = 0;
          members = remaining.map((m, i) => {
            const rank = prevOriginal !== null && m.rank === prevOriginal ? prevNew : i + 1;
            prevOriginal = m.rank;
            prevNew = rank;
            return { entryId: m.entryId, rank };
          });
        }
        add({
          groupId: `${race.raceId}:${c.id}:${d.id}`,
          raceId: race.raceId,
          kind: "category",
          label: `${c.label} ${d.label}`,
          division: d.id,
          categoryId: c.id,
          status: cfg.status,
          finishers: total,
          withheldReason: null,
          podium: podiumFrom(members, cfg.podiumSize),
        });
      }
    }
  }

  return { groups, byEntry };
}
