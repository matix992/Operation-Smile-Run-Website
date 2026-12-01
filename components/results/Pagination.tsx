import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { SITE } from "@/config/event";
import { resultsHref, type ResultsQuery } from "@/lib/data/results";

function pageList(page: number, pages: number): (number | "…")[] {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export function Pagination({ q, page, pages, total }: { q: ResultsQuery; page: number; pages: number; total: number }) {
  return (
    <nav className="pager" aria-label="Paginación de resultados">
      <p className="small muted tnum">
        Página {page} de {pages} · {total} {total === 1 ? "resultado" : "resultados"}
      </p>
      {pages > 1 ? (
        <ul className="pager__pages">
          <li>
            <Link className="pager__link" href={resultsHref({ ...q, page: page - 1 })} aria-disabled={page <= 1 ? "true" : undefined} tabIndex={page <= 1 ? -1 : undefined}>
              <Icon name="chevronLeft" size="s" />
              <span className="visually-hidden">Página anterior</span>
            </Link>
          </li>
          {pageList(page, pages).map((p, i) =>
            p === "…" ? (
              <li key={`gap-${i}`} aria-hidden="true" className="pager__link" style={{ border: 0, background: "none" }}>
                …
              </li>
            ) : (
              <li key={p}>
                <Link className="pager__link" href={resultsHref({ ...q, page: p })} aria-current={p === page ? "page" : undefined} aria-label={`Página ${p}`}>
                  {p}
                </Link>
              </li>
            ),
          )}
          <li>
            <Link className="pager__link" href={resultsHref({ ...q, page: page + 1 })} aria-disabled={page >= pages ? "true" : undefined} tabIndex={page >= pages ? -1 : undefined}>
              <span className="visually-hidden">Página siguiente</span>
              <Icon name="chevronRight" size="s" />
            </Link>
          </li>
        </ul>
      ) : null}
      <div className="small" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <span className="muted">Por página:</span>
        {SITE.pageSizes.map((n) =>
          n === q.perPage ? (
            <strong key={n} aria-current="true" className="tnum">
              {n}
            </strong>
          ) : (
            <Link key={n} href={resultsHref({ ...q, perPage: n, page: 1 })} className="tnum">
              {n}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}
