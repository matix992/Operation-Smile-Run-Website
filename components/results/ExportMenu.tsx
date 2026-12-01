import { Icon } from "@/components/ui/Icon";
import { CATEGORY_SLUG } from "@/lib/data/labels";
import type { ResultsQuery } from "@/lib/data/results";
import { getRaceConfig } from "@/config/event";

function exportHref(q: ResultsQuery, format: "csv" | "pdf", scope: "vista" | "completo") {
  const sp = new URLSearchParams({ formato: format, distancia: getRaceConfig(q.raceId)?.slug ?? q.raceId });
  if (scope === "vista") {
    if (q.division) sp.set("genero", q.division);
    if (q.categoryId) sp.set("categoria", CATEGORY_SLUG[q.categoryId] ?? q.categoryId);
    if (q.status) sp.set("estado", q.status);
    if (q.q) sp.set("q", q.q);
    if (q.sort !== "puesto") sp.set("orden", q.sort);
    if (q.dir === "desc") sp.set("dir", "desc");
  }
  return `/api/exportar?${sp.toString()}`;
}

/** Native <details> menu: no client JavaScript needed. */
export function ExportMenu({ q, filtered, filteredCount, totalCount }: { q: ResultsQuery; filtered: boolean; filteredCount: number; totalCount: number }) {
  const race = getRaceConfig(q.raceId)?.name ?? q.raceId;
  return (
    <details className="menu no-print">
      <summary className="btn btn--secondary btn--sm">
        <Icon name="download" size="s" /> Exportar
      </summary>
      <div className="menu__panel">
        {filtered ? (
          <div className="menu__group">
            <p className="menu__label">Vista actual ({filteredCount})</p>
            <a href={exportHref(q, "csv", "vista")} download>
              CSV <span className="muted">hoja de cálculo</span>
            </a>
            <a href={exportHref(q, "pdf", "vista")} download>
              PDF <span className="muted">para imprimir</span>
            </a>
          </div>
        ) : null}
        <div className="menu__group">
          <p className="menu__label">
            {race} completo ({totalCount})
          </p>
          <a href={exportHref(q, "csv", "completo")} download>
            CSV <span className="muted">hoja de cálculo</span>
          </a>
          <a href={exportHref(q, "pdf", "completo")} download>
            PDF <span className="muted">para imprimir</span>
          </a>
        </div>
      </div>
    </details>
  );
}
