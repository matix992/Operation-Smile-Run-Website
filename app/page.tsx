import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { AthleteSearch } from "@/components/ui/AthleteSearch";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle, SmileArc } from "@/components/ui/SmileArc";
import { ResultsList } from "@/components/results/ResultsList";
import { ProvisionalNotice } from "@/components/ui/ProvisionalNotice";
import { CATEGORIES, EVENT } from "@/config/event";
import { getAwardGroups, getEntry, getRaces, topFinishers } from "@/lib/data/results";
import { entryName } from "@/lib/data/labels";
import { formatClock, formatEventDate } from "@/lib/formatting/dates";
import { formatDuration } from "@/lib/formatting/time";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const races = getRaces();
  const published = races.filter((r) => r.stats.resultsAvailable);
  const pending = races.filter((r) => !r.stats.resultsAvailable);
  const main = published[0];

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__grid">
          <div>
            <p className="hero__eyebrow">
              <span>Resultados</span>
              <span aria-hidden="true">·</span>
              <span>{formatEventDate(EVENT.date)}</span>
              <span aria-hidden="true">·</span>
              <span>{EVENT.city}</span>
            </p>
            <h1 id="hero-title" className="hero__title">
              {EVENT.name}
            </h1>
            <p className="hero__slogan">Cada kilómetro, una sonrisa.</p>
            <div className="hero__search">
              <span className="hero__search-label" id="hero-search-label">
                Encuentra tu resultado
              </span>
              <AthleteSearch variant="hero" label="Encuentra tu resultado: busca por nombre o número de dorsal" placeholder="Tu nombre o número de dorsal" />
            </div>
            <div className="hero__actions">
              <Link href="/resultados" className="btn btn--accent">
                Ver resultados <Icon name="arrowRight" size="s" />
              </Link>
              <Link href="/premiacion" className="btn btn--on-dark">
                Premiación
              </Link>
            </div>
          </div>
          <dl className="hero__facts" aria-label="Datos de la carrera">
            {races.map(({ config, stats }) => (
              <div className="hero__fact" key={config.raceId}>
                <dt>{config.name}</dt>
                {stats.resultsAvailable ? (
                  <dd>{stats.finishers} llegadas</dd>
                ) : (
                  <dd className="is-pending">Resultados aún no publicados</dd>
                )}
              </div>
            ))}
            {main?.stats.startTimeLocal ? (
              <div className="hero__fact">
                <dt>Partida {main.config.name}</dt>
                <dd>{formatClock(main.stats.startTimeLocal)}</dd>
              </div>
            ) : null}
            <div className="hero__fact">
              <dt>Lugar</dt>
              <dd style={{ fontSize: "var(--text-base)" }}>{EVENT.venue}</dd>
            </div>
          </dl>
        </div>
        <SmileArc className="hero__arc" stretch />
      </section>

      <ProvisionalNotice />

      {main ? (
        <section className="section section--tight" aria-labelledby="stats-title">
          <div className="container">
            <h2 id="stats-title" className="visually-hidden">
              Cifras de la carrera
            </h2>
            <div className="stats">
              <div className="stat">
                <span className="stat__value">{main.stats.finishers}</span>
                <span className="stat__label">llegadas registradas en {main.config.name}</span>
              </div>
              <div className="stat">
                <span className="stat__value">{main.stats.divisionCounts.femenino ?? 0}</span>
                <span className="stat__label">mujeres finalizaron</span>
              </div>
              <div className="stat">
                <span className="stat__value">{main.stats.divisionCounts.masculino ?? 0}</span>
                <span className="stat__label">hombres finalizaron</span>
              </div>
              <div className="stat">
                <span className="stat__value">{main.config.categories.length}</span>
                <span className="stat__label">categorías por edad ({CATEGORIES.filter((c) => main.config.categories.includes(c.id)).map((c) => c.label).join(", ")})</span>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {main ? (
        <section className="section section--tight" aria-labelledby="preview-title" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head">
              <SectionTitle id="preview-title">Primeros en llegar</SectionTitle>
              <Link href={`/resultados?distancia=${main.config.slug}`} className="link-arrow">
                Ver todos los resultados <Icon name="arrowRight" size="s" />
              </Link>
            </div>
            {pending.length ? (
              <p className="small muted" style={{ marginBottom: "var(--space-4)" }}>
                {pending.map((p) => p.config.name).join(" y ")}: los resultados aún no han sido publicados.
              </p>
            ) : null}
            <div className="preview-grid">
              {published.map(({ config, stats }) => (
                <article className="card preview-card" key={config.raceId} aria-labelledby={`top-${config.raceId}`}>
                  <header className="card__head">
                    <h3 id={`top-${config.raceId}`} className="card__title">
                      {config.name} · Clasificación general
                    </h3>
                    <span className="small muted tnum">{stats.finishers} llegadas</span>
                  </header>
                  <ResultsList rows={topFinishers(config.raceId, 5)} always label={`Primeros cinco de ${config.name}`} />
                  <footer className="card__foot">
                    <Link href={`/resultados?distancia=${config.slug}`} className="link-arrow">
                      Ver los {stats.finishers} resultados de {config.name} <Icon name="arrowRight" size="s" />
                    </Link>
                  </footer>
                </article>
              ))}
              {main ? <GeneralPodiums raceId={main.config.raceId} raceName={main.config.name} slug={main.config.slug} /> : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section section--alt" aria-labelledby="about-title">
        <div className="container about">
          <figure>
            <div className="about__photo">
              <Image
                src="/images/operacion-sonrisa-nino.jpg"
                alt="Un niño sonríe mientras sostiene la fotografía de un niño con labio fisurado."
                width={758}
                height={900}
                sizes="(min-width: 900px) 420px, 100vw"
                loading="lazy"
              />
            </div>
          </figure>
          <div className="prose">
            <SectionTitle id="about-title">Corrimos por una sonrisa</SectionTitle>
            <p className="lead">
              La {EVENT.name} reunió a corredores de Cochabamba para apoyar la labor de la {EVENT.beneficiary}.
            </p>
            <p>
              Operación Sonrisa es una organización médica sin fines de lucro que brinda cirugías seguras y gratuitas a niñas,
              niños y adultos con labio y paladar fisurado. La carrera fue organizada por el {EVENT.organizer}, un club
              estudiantil del {EVENT.organizerSchool}.
            </p>
            <p>
              <Link href="/evento" className="link-arrow">
                Información del evento <Icon name="arrowRight" size="s" />
              </Link>
            </p>
            <div className="partners">
              <div className="partner">
                <span className="partner__role">Organiza</span>
                <div className="partner__logo">
                  <Image src="/branding/operation-smile-ccs.png" alt="Operation Smile CCS" width={739} height={261} sizes="160px" />
                </div>
              </div>
              <div className="partner">
                <span className="partner__role">A beneficio de</span>
                <div className="partner__logo">
                  <Image src="/branding/operacion-sonrisa-bolivia.png" alt="Fundación Operación Sonrisa Bolivia" width={1200} height={246} sizes="280px" />
                </div>
              </div>
              <div className="partner">
                <span className="partner__role">Cronometraje</span>
                <span className="partner__text">{EVENT.timingProvider.name}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="info-title">
        <div className="container info-grid">
          <div>
            <SectionTitle id="info-title">El evento</SectionTitle>
            <p className="lead" style={{ marginTop: "var(--space-4)" }}>
              La carrera se realizó el {formatEventDate(EVENT.date, { weekday: true })} con salida y llegada en {EVENT.venue}, {EVENT.venueArea}.
            </p>
            <p style={{ marginTop: "var(--space-5)", display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
              <a className="btn btn--secondary" href={EVENT.mapsUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="mapPin" size="s" /> Ver ubicación en Google Maps <span className="visually-hidden">(se abre en una pestaña nueva)</span>
              </a>
              <Link className="btn btn--secondary" href="/evento">
                Más información del evento
              </Link>
            </p>
          </div>
          <dl className="facts">
            <div>
              <dt>Fecha</dt>
              <dd>{formatEventDate(EVENT.date)}</dd>
            </div>
            <div>
              <dt>Salida y llegada</dt>
              <dd>
                {EVENT.venue}, {EVENT.venueArea}, {EVENT.city}
              </dd>
            </div>
            <div>
              <dt>Distancias</dt>
              <dd>{races.map((r) => r.config.name).join(" y ")}</dd>
            </div>
            {main?.stats.startTimeLocal ? (
              <div>
                <dt>Partida {main.config.name}</dt>
                <dd className="tnum">{formatClock(main.stats.startTimeLocal)} (registrada por el cronometraje)</dd>
              </div>
            ) : null}
            <div>
              <dt>Organiza</dt>
              <dd>{EVENT.organizer}</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}

function GeneralPodiums({ raceId, raceName, slug }: { raceId: string; raceName: string; slug: string }) {
  const groups = getAwardGroups(raceId).filter((g) => g.kind === "division" && !g.withheldReason);
  if (!groups.length) return null;
  return (
    <article className="card" aria-labelledby="podiums-title">
      <header className="card__head">
        <h3 id="podiums-title" className="card__title">
          {raceName} · Podios generales
        </h3>
      </header>
      {groups.map((g) => (
        <div key={g.groupId}>
          <h4 className="podium-mini__heading">{g.label.replace("General ", "")}</h4>
          <ol className="podium-mini">
            {g.podium.map((p) => {
              const e = getEntry(p.entryId)!;
              const tone = p.position === 1 ? "gold" : p.position === 2 ? "silver" : "bronze";
              return (
                <li key={p.entryId} style={{ ["--medal" as string]: `var(--medal-${tone})`, ["--medal-bg" as string]: `var(--medal-${tone}-bg)` }}>
                  <Link href={`/resultados/${e.entryId}`}>
                    <span className="podium-mini__pos" aria-label={`Puesto ${p.position}`}>
                      {p.position}
                    </span>
                    <span className="podium-mini__name">{entryName(e)}</span>
                    <span className="podium-mini__time">{formatDuration(e.officialTimeMs)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      <footer className="card__foot">
        <Link href={`/premiacion?distancia=${slug}`} className="link-arrow">
          Ver premiación por categorías <Icon name="arrowRight" size="s" />
        </Link>
      </footer>
    </article>
  );
}
