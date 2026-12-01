import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { getRaces } from "@/lib/data/results";

/** Distance cards. Distances without published results are shown, but not as links. */
export function DistanceSelector({ current, base }: { current: string; base: "/resultados" | "/premiacion" }) {
  return (
    <nav aria-label="Distancia">
      <ul className="distance-grid" style={{ listStyle: "none", padding: 0 }}>
        {getRaces().map(({ config, stats }) => {
          const selected = config.raceId === current;
          if (!stats.resultsAvailable) {
            return (
              <li key={config.raceId}>
                <div className="distance-card distance-card--disabled" aria-disabled="true">
                  <span className="distance-card__name">{config.name}</span>
                  <span className="distance-card__meta">Resultados aún no publicados</span>
                </div>
              </li>
            );
          }
          return (
            <li key={config.raceId}>
              <Link href={`${base}?distancia=${config.slug}`} className="distance-card" aria-current={selected ? "true" : undefined}>
                <span className="distance-card__name">{config.name}</span>
                <span className="distance-card__meta tnum">
                  {stats.finishers} llegadas registradas
                </span>
                {selected ? <Icon name="check" className="distance-card__check" /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Resultados / Premiación switch that keeps the selected distance. */
export function ViewTabs({ current, raceSlug }: { current: "resultados" | "premiacion"; raceSlug: string }) {
  return (
    <nav className="seg" aria-label="Vista">
      <Link href={`/resultados?distancia=${raceSlug}`} className="seg__item" aria-current={current === "resultados" ? "page" : undefined}>
        Resultados
      </Link>
      <Link href={`/premiacion?distancia=${raceSlug}`} className="seg__item" aria-current={current === "premiacion" ? "page" : undefined}>
        Premiación
      </Link>
    </nav>
  );
}
