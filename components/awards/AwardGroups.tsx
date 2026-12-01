import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { categoryWithAges, entryName } from "@/lib/data/labels";
import { getEntry } from "@/lib/data/results";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import type { AwardGroup } from "@/schemas";

export function PodiumCard({ position, entryId }: { position: number; entryId: string }) {
  const e = getEntry(entryId);
  if (!e) return null;
  const tone = Math.min(position, 3);
  const content = (
    <>
      <span className="medal" aria-hidden="true">
        {position}
        <span>º</span>
      </span>
      <span className="visually-hidden">Puesto {position}: </span>
      <span className="podium-card__name">{entryName(e)}</span>
      <span className="podium-card__meta tnum">
        Dorsal {e.bib} · {categoryWithAges(e.categoryId)}
      </span>
      <span className="podium-card__stats">
        <span className="podium-card__time">{formatDuration(e.officialTimeMs)}</span>
        <span className="podium-card__pace tnum">{formatPace(e.paceSecondsPerKm)} min/km</span>
      </span>
    </>
  );
  return (
    <li style={{ listStyle: "none" }}>
      {e.profileAvailable ? (
        <Link href={`/resultados/${e.entryId}`} className={`podium-card podium-card--${tone}`}>
          {content}
        </Link>
      ) : (
        <div className={`podium-card podium-card--${tone}`}>{content}</div>
      )}
    </li>
  );
}

export function AwardGroupSection({ group }: { group: AwardGroup }) {
  return (
    <details className="award-group" open data-award-group>
      <summary>
        <span>
          <span className="award-group__title">{group.label}</span>
          <span className="award-group__meta tnum" style={{ display: "block" }}>
            {group.finishers} {group.finishers === 1 ? "llegada" : "llegadas"}
            {group.categoryId ? ` · ${categoryWithAges(group.categoryId)}` : ""}
          </span>
        </span>
        <Icon name="chevronDown" className="award-group__chev" />
      </summary>
      <div className="award-group__body">
        {group.withheldReason ? (
          <p className="notice notice--warning">
            <Icon name="alert" size="s" />
            <span>Podio retenido hasta su confirmación: {group.withheldReason}</span>
          </p>
        ) : group.podium.length ? (
          <ol className="podium" style={{ padding: 0 }}>
            {group.podium.map((p) => (
              <PodiumCard key={p.entryId} position={p.position} entryId={p.entryId} />
            ))}
          </ol>
        ) : (
          <p className="muted small">Sin llegadas en esta categoría.</p>
        )}
      </div>
    </details>
  );
}
