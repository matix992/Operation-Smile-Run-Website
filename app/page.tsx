import type { Metadata } from "next";
import Link from "next/link";
import { Grid, Col, Photo, Section } from "@/components/layout/primitives";
import { SearchBox } from "@/components/ops/SearchBox";
import { Bib, Button, DuoHeadline, ImpactStat, TopFiveCard } from "@/components/ops/ops";
import { CAUSE, EVENT } from "@/config/event";
import { getRaces, isSampleData, raceCounts, resultsHref, topFinishers } from "@/lib/data/results";
import { toRow } from "@/lib/data/view";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const bs = (n: number) => `Bs ${n.toLocaleString("es-BO")}`;

export default function HomePage() {
  // 5K first: it is the main distance and carries the section's one yellow header.
  const races = [...getRaces()].sort((a, b) => b.config.distanceMeters - a.config.distanceMeters);
  const counts = races.map((r) => ({ ...raceCounts(r.config.raceId), meters: r.config.distanceMeters }));
  const runners = counts.reduce((s, c) => s + c.started, 0);
  const kmTogether = Math.round(counts.reduce((s, c) => s + (c.finished * c.meters) / 1000, 0));

  // Impact numbers: only live or organizer-confirmed values are shown (never "[000]").
  const stats = [
    { value: runners.toLocaleString("es-BO"), label: "Corredores", note: isSampleData() ? "datos de ejemplo" : undefined },
    { value: kmTogether.toLocaleString("es-BO"), label: "Km recorridos juntos" },
    // TODO(organizer): set CAUSE.raisedBs and CAUSE.surgeries in config/event.ts to show these two.
    ...(CAUSE.raisedBs != null ? [{ value: bs(CAUSE.raisedBs), label: "Recaudados" }] : []),
    ...(CAUSE.surgeries != null ? [{ value: CAUSE.surgeries.toLocaleString("es-BO"), label: "Sonrisas", note: "cirugías gratuitas para niños" }] : []),
  ];

  return (
    <>
      {/* 1 · Hero: one yellow element, the bib. */}
      <Section className="hero grain" labelledBy="hero-title">
        <Grid align="center">
          <Col span={7}>
            <p className="label hero__kicker">
              {EVENT.dateShort} · {EVENT.city} · corre por una causa
            </p>
            <DuoHeadline as="h1" size="xl" serif="Los" display="Resultados" id="hero-title" />
            <p className="lede hero__lede">
              Gracias por correr la {EVENT.campaignName}. Busca tu tiempo, mira tu puesto y descarga tu certificado finisher.
            </p>
            <div className="hero__actions">
              <Button variant="secondary" icon="search" href="#buscar">
                Busca tu tiempo
              </Button>
              <Button variant="ghost" href="/resultados">
                Ver resultados
              </Button>
            </div>
          </Col>
          <Col span={5} className="hero__bib">
            <Bib number="026" distance="5K" float tilt={-6} />
          </Col>
        </Grid>
      </Section>

      {/* 2 · Search band */}
      <Section ground="band" className="search-band" labelledBy="buscar-title">
        <div id="buscar" className="search-band__inner">
          <h2 id="buscar-title" className="visually-hidden">
            Busca tu tiempo
          </h2>
          <SearchBox size="lg" placeholder="Tu nombre o número de dorsal" describedBy="buscar-help" />
          <p id="buscar-help" className="body-sm search-band__help">
            Escribe tu nombre o número de dorsal.
          </p>
        </div>
      </Section>

      {/* 3 · Results by distance */}
      <Section labelledBy="top-title">
        <DuoHeadline as="h2" size="md" serif="Los más" display="Rápidos" id="top-title" />
        <div className="top5-grid">
          {races.map(({ config, stats }, i) => {
            const href = resultsHref({ raceId: config.raceId });
            if (!stats.resultsAvailable) {
              return (
                <section key={config.raceId} className="ops-top5 ops-top5--quiet" aria-label={`Primeros 5 · ${config.name}`}>
                  <div className="ops-top5__head">
                    <div>
                      <div className="ops-label">{config.subtitle}</div>
                      <div className="ops-top5__title">{config.name}</div>
                    </div>
                  </div>
                  <p className="ops-top5__empty body-sm muted">Resultados aún no publicados.</p>
                </section>
              );
            }
            return (
              <TopFiveCard
                key={config.raceId}
                distance={config.name}
                course={config.subtitle}
                rows={topFinishers(config.raceId, 5).map((e) => toRow(e))}
                finishers={stats.finishers}
                href={href}
                brand={i === 0}
              />
            );
          })}
        </div>
      </Section>

      {/* 4 · Impact band */}
      <Section ground="band" labelledBy="gracias-title">
        <DuoHeadline as="h2" size="md" serif="¡Gracias" display="por correr!" id="gracias-title" />
        <div className="impact-row">
          {stats.map((s) => (
            <ImpactStat key={s.label} value={s.value} label={s.label} note={s.note} />
          ))}
        </div>
      </Section>

      {/* 5 · Medal (Crema): the primary button is this screen's yellow. */}
      <Section ground="crema" labelledBy="medalla-title">
        <Grid align="center">
          <Col span={5}>
            {/* TODO(organizer): medal photo (duotone). Placeholder until supplied; the medal is never redrawn. */}
            <Photo ratio="4 / 5" />
          </Col>
          <Col span={6} start={7}>
            <DuoHeadline as="h2" size="lg" serif="Corre. Llega." display="Llévatela." id="medalla-title" />
            <p className="lede">Hecha para finishers. Tu certificado es tu dorsal oficial con tu nombre, tu tiempo y tu ritmo: descárgalo en PDF para imprimirlo o compártelo como imagen.</p>
            <div className="medal__action">
              <Button icon="download" href="#buscar">
                Descarga tu certificado
              </Button>
            </div>
          </Col>
        </Grid>
      </Section>

      {/* 6 · ¿Por qué corremos? */}
      <Section className="grain" labelledBy="causa-title">
        <Grid align="center">
          <Col span={6}>
            <DuoHeadline as="h2" size="lg" serif="¿Por qué" display="corremos?" id="causa-title" />
          </Col>
          <Col span={6}>
            <div className="prose">
              <p className="body-lg">
                Corremos para apoyar a la {EVENT.beneficiary} y sus cirugías gratuitas para niños con labio y paladar fisurado.
              </p>
              {/* TODO(organizer): CAUSE.donatedPercent ("[X]%" in the post). Shown here at num-hero in accent once confirmed. */}
              {CAUSE.donatedPercent != null ? (
                <p className="cause__figure">
                  <span className="num-hero">{CAUSE.donatedPercent}%</span>
                  <span className="body-sm">de lo recaudado va para Operación Sonrisa.</span>
                </p>
              ) : null}
              <p>
                <Link className="ops-link" href="/la-causa">
                  Conoce Operación Sonrisa
                </Link>
              </p>
            </div>
          </Col>
        </Grid>
      </Section>
    </>
  );
}
