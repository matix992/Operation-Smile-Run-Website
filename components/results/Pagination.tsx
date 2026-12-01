import Link from "next/link";
import { Icon } from "@/components/ops/Icon";
import { resultsHref, type ResultsQuery } from "@/lib/data/results";

/** Compact page list: 1 … 4 5 6 … 12. 50 rows per page. */
function pageList(page: number, pages: number): (number | "gap")[] {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1]! > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({ q, page, pages }: { q: ResultsQuery; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (p: number) => resultsHref({ ...q, page: p });
  return (
    <nav className="pager" aria-label="Paginación">
      {page > 1 ? (
        <Link className="pager__step" href={href(page - 1)} aria-label="Página anterior">
          <Icon name="prev" />
        </Link>
      ) : null}
      <ul className="pager__list">
        {pageList(page, pages).map((p, i) =>
          p === "gap" ? (
            <li key={`g${i}`} aria-hidden="true" className="pager__gap">
              …
            </li>
          ) : (
            <li key={p}>
              <Link className="pager__num ops-num" href={href(p)} aria-current={p === page ? "page" : undefined} aria-label={`Página ${p}`}>
                {p}
              </Link>
            </li>
          ),
        )}
      </ul>
      {page < pages ? (
        <Link className="pager__step" href={href(page + 1)} aria-label="Página siguiente">
          <Icon name="next" />
        </Link>
      ) : null}
    </nav>
  );
}
