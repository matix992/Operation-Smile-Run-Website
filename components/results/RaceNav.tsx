import Link from "next/link";
import { RaceCard } from "@/components/ops/ops";
import { getRaces, raceCounts } from "@/lib/data/results";

/** RaceCard × n: the distance selector of /resultados and /premiacion (scrolls horizontally on mobile). */
export function RaceCards({ current, base }: { current: string; base: "/resultados" | "/premiacion" }) {
  return (
    <nav className="race-cards" aria-label="Distancia">
      {[...getRaces()].sort((a, b) => b.config.distanceMeters - a.config.distanceMeters).map(({ config, stats }) => {
        const c = raceCounts(config.raceId);
        return (
          <RaceCard
            key={config.raceId}
            title={config.name}
            subtitle={config.subtitle}
            started={c.started}
            finished={c.finished}
            pending={!stats.resultsAvailable}
            active={config.raceId === current}
            href={`${base}?distancia=${config.slug}`}
          />
        );
      })}
    </nav>
  );
}

/** Resultados · Premiación pill tabs. */
export function ViewTabs({ current, raceSlug }: { current: "resultados" | "premiacion"; raceSlug: string }) {
  const tabs = [
    { id: "resultados", label: "Resultados", href: `/resultados?distancia=${raceSlug}` },
    { id: "premiacion", label: "Premiación", href: `/premiacion?distancia=${raceSlug}` },
  ] as const;
  return (
    <nav className="tabs" aria-label="Vista">
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} aria-current={t.id === current ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
