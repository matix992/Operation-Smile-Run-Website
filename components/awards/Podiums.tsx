import { PodiumCard } from "@/components/ops/ops";
import { divisionLabel } from "@/lib/data/labels";
import { getEntry } from "@/lib/data/results";
import { runnerHref, runnerMeta } from "@/lib/data/view";
import { entryName } from "@/lib/data/labels";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import type { AwardGroup } from "@/schemas";

/** One podium row (a category × Damas/Varones group): counter (3/3) and three PodiumCards. */
export function PodiumRow({ group, size, title }: { group: AwardGroup; size: number; title: string }) {
  const filled = group.podium.length;
  return (
    <div className="podium-row">
      <div className="podium-row__head">
        <h3 className="podium-row__title">{group.division ? divisionLabel(group.division) : title}</h3>
        <span className="ops-label ops-muted tnum">
          {Math.min(filled, size)}/{size}
        </span>
      </div>
      {group.withheldReason ? (
        <p className="body-sm muted">Podio en revisión. Lo publicaremos cuando la organización lo confirme.</p>
      ) : filled === 0 ? (
        <p className="body-sm muted">
          {group.finishers > 0
            ? "Quienes llegaron primero en esta categoría ya están en el podio general: sin doble premio."
            : "Nadie de esta categoría cruzó la meta."}
        </p>
      ) : (
        <ol className="podium-row__cards">
          {group.podium.map((p) => {
            const e = getEntry(p.entryId);
            if (!e) return null;
            return (
              <li key={p.entryId}>
                <PodiumCard
                  place={Math.min(3, p.position) as 1 | 2 | 3}
                  category={title}
                  name={entryName(e)}
                  bib={e.bib}
                  meta={runnerMeta(e)}
                  time={formatDuration(e.officialTimeMs)}
                  pace={formatPace(e.paceSecondsPerKm)}
                  href={runnerHref(e)}
                />
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
