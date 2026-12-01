import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { AwardMark, StatusBadge } from "@/components/ui/Badges";
import { getRaceConfig } from "@/config/event";
import { categoryLabel, divisionShort, entryName, groupShort } from "@/lib/data/labels";
import { formatDuration, formatPace, isoDuration } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";
import { resultsHref, type ResultsQuery, type SortKey } from "@/lib/data/results";

function awardsProvisional(e: PublicEntry) {
  return getRaceConfig(e.raceId)?.awards.status !== "confirmed";
}

/** Mobile-first result rows (also used for homepage previews). */
export function ResultsList({ rows, always = false, label }: { rows: PublicEntry[]; always?: boolean; label: string }) {
  return (
    <ol className={`rlist${always ? " rlist--always" : ""}`} aria-label={label}>
      {rows.map((e) => {
        const body = (
          <>
            <span className="rrow__rank tnum" aria-label={e.overallRank ? `Posición ${e.overallRank}` : "Sin posición"}>
              {e.overallRank ?? "—"}
            </span>
            <span>
              <span className={`rrow__name${e.displayName ? "" : " athlete-cell__name--unknown"}`}>{entryName(e)}</span>
              <span className="rrow__meta tnum" style={{ display: "block" }}>
                Dorsal {e.bib}
                {e.categoryId ? ` · ${groupShort(e)}` : ""}
              </span>
              {e.awards.length || e.status !== "FINISHED" || !e.displayName ? (
                <span className="rrow__marks">
                  {e.awards.map((a) => (
                    <AwardMark key={a.groupId} award={a} provisional={awardsProvisional(e)} />
                  ))}
                  {!e.displayName ? <span className="badge badge--status-pending">En verificación</span> : null}
                  {e.status !== "FINISHED" ? <StatusBadge status={e.status} /> : null}
                </span>
              ) : null}
            </span>
            <span className="rrow__time">
              <time dateTime={isoDuration(e.officialTimeMs)}>{formatDuration(e.officialTimeMs)}</time>
              <span className="rrow__pace tnum">{formatPace(e.paceSecondsPerKm)}/km</span>
              {e.profileAvailable ? <Icon name="chevronRight" size="s" className="rrow__chev" /> : null}
            </span>
          </>
        );
        return (
          <li key={e.entryId}>
            {e.profileAvailable ? (
              <Link href={`/resultados/${e.entryId}`} className="rrow">
                {body}
              </Link>
            ) : (
              <div className="rrow">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function SortHeader({ q, sortKey, label, num }: { q: ResultsQuery; sortKey: SortKey; label: string; num?: boolean }) {
  const active = q.sort === sortKey;
  const nextDir = active && q.dir === "asc" ? "desc" : "asc";
  const href = resultsHref({ ...q, sort: sortKey, dir: nextDir, page: 1 });
  return (
    <th scope="col" className={num ? "num" : undefined} aria-sort={active ? (q.dir === "asc" ? "ascending" : "descending") : undefined}>
      <Link href={href} scroll={false} title={`Ordenar por ${label.toLowerCase()}`}>
        {label}
        {active ? <Icon name={q.dir === "asc" ? "sortAsc" : "sortDesc"} size="s" /> : null}
      </Link>
    </th>
  );
}

/** Desktop results table. Sorting changes the view only, never the ranks. */
export function ResultsTable({ rows, q, showChip, showStatus, caption }: { rows: PublicEntry[]; q: ResultsQuery; showChip: boolean; showStatus: boolean; caption: string }) {
  return (
    <div className="rtable-wrap">
      <table className="rtable">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <SortHeader q={q} sortKey="puesto" label="Pos." />
            <SortHeader q={q} sortKey="nombre" label="Atleta" />
            <SortHeader q={q} sortKey="dorsal" label="Dorsal" num />
            <th scope="col">Género</th>
            <th scope="col">Categoría</th>
            <th scope="col" className="num">
              <abbr title="Posición por género" style={{ textDecoration: "none" }}>Pos. gén.</abbr>
            </th>
            <th scope="col" className="num">
              <abbr title="Posición por categoría" style={{ textDecoration: "none" }}>Pos. cat.</abbr>
            </th>
            <SortHeader q={q} sortKey="tiempo" label="Tiempo oficial" num />
            {showChip ? <SortHeader q={q} sortKey="chip" label="Tiempo chip" num /> : null}
            <SortHeader q={q} sortKey="ritmo" label="Ritmo" num />
            {showStatus ? <th scope="col">Estado</th> : null}
            <th scope="col" className="col-go">
              <span className="visually-hidden">Detalles</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.entryId}>
              <td className="col-rank tnum">{e.overallRank ?? "—"}</td>
              <td>
                <div className="athlete-cell">
                  {e.profileAvailable ? (
                    <Link href={`/resultados/${e.entryId}`} className="athlete-cell__name">
                      {entryName(e)}
                    </Link>
                  ) : (
                    <span className="athlete-cell__name athlete-cell__name--unknown">{entryName(e)}</span>
                  )}
                  {e.awards.length || !e.displayName ? (
                    <span className="athlete-cell__marks">
                      {e.awards.map((a) => (
                        <AwardMark key={a.groupId} award={a} provisional={awardsProvisional(e)} />
                      ))}
                      {!e.displayName ? <span className="badge badge--status-pending">En verificación</span> : null}
                    </span>
                  ) : null}
                </div>
              </td>
              <td className="num tnum">{e.bib}</td>
              <td>
                <abbr title={e.division ? (e.division === "femenino" ? "Femenino" : "Masculino") : "Sin dato"} style={{ textDecoration: "none" }}>
                  {divisionShort(e.division)}
                </abbr>
              </td>
              <td>{categoryLabel(e.categoryId)}</td>
              <td className="num tnum">{e.divisionRank ?? "—"}</td>
              <td className="num tnum">{e.categoryRank ?? "—"}</td>
              <td className="num col-time">
                <time dateTime={isoDuration(e.officialTimeMs)}>{formatDuration(e.officialTimeMs)}</time>
              </td>
              {showChip ? (
                <td className="num tnum" title={e.chipTimeNote ?? undefined}>
                  {e.chipTimeMs != null ? formatDuration(e.chipTimeMs) : e.chipTimeNote ? "En revisión" : "—"}
                </td>
              ) : null}
              <td className="num tnum">{formatPace(e.paceSecondsPerKm)}</td>
              {showStatus ? (
                <td>
                  <StatusBadge status={e.status} />
                </td>
              ) : null}
              <td className="col-go">
                {e.profileAvailable ? (
                  <Link href={`/resultados/${e.entryId}`} className="icon-btn" aria-label={`Ver resultado de ${entryName(e)}`} style={{ width: 36, height: 36 }}>
                    <Icon name="chevronRight" size="s" />
                  </Link>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
