import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SmileArc";
import { CATEGORIES, EVENT } from "@/config/event";
import { getRaces } from "@/lib/data/results";
import { formatClock, formatEventDate } from "@/lib/formatting/dates";
import { formatDuration } from "@/lib/formatting/time";

export const metadata: Metadata = {
  title: "Información del evento",
  description: `Fecha, lugar, distancias y categorías de la ${EVENT.name}.`,
  alternates: { canonical: "/evento" },
};

export default function EventPage() {
  const races = getRaces();
  return (
    <>
      <div className="page-head">
        <div className="container">
          <SectionTitle as="h1" className="page-head__title">
            Información del evento
          </SectionTitle>
          <p className="page-head__sub">
            La carrera se realizó el {formatEventDate(EVENT.date, { weekday: true })}. Esta página resume cómo fue el evento.
          </p>
        </div>
      </div>

      <div className="container stack" style={{ paddingBlock: "var(--space-7) var(--space-8)" }}>
        <section className="info-grid" aria-labelledby="where-title">
          <div>
            <h2 id="where-title" className="subhead">
              Fecha y lugar
            </h2>
            <dl className="facts">
              <div>
                <dt>Fecha</dt>
                <dd>{formatEventDate(EVENT.date, { weekday: true })}</dd>
              </div>
              <div>
                <dt>Salida y llegada</dt>
                <dd>
                  {EVENT.venue}, {EVENT.venueArea}
                </dd>
              </div>
              <div>
                <dt>Ciudad</dt>
                <dd>
                  {EVENT.city}, {EVENT.country}
                </dd>
              </div>
              <div>
                <dt>Organiza</dt>
                <dd>
                  {EVENT.organizer} ({EVENT.organizerSchool})
                </dd>
              </div>
              <div>
                <dt>A beneficio de</dt>
                <dd>{EVENT.beneficiary}</dd>
              </div>
              <div>
                <dt>Cronometraje</dt>
                <dd>{EVENT.timingProvider.name}</dd>
              </div>
            </dl>
            <p style={{ marginTop: "var(--space-5)" }}>
              <a className="btn btn--secondary" href={EVENT.mapsUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="mapPin" size="s" /> Abrir en Google Maps <span className="visually-hidden">(se abre en una pestaña nueva)</span>
              </a>
            </p>
          </div>
          <div>
            <h2 className="subhead">Distancias</h2>
            <dl className="facts">
              {races.map(({ config, stats }) => (
                <div key={config.raceId}>
                  <dt>{config.name}</dt>
                  <dd className="tnum">
                    {stats.resultsAvailable ? (
                      <>
                        {stats.finishers} llegadas registradas
                        {stats.startTimeLocal ? ` · partida ${formatClock(stats.startTimeLocal)}` : ""}
                        {stats.medianTimeMs ? ` · tiempo mediano ${formatDuration(stats.medianTimeMs)}` : ""}
                      </>
                    ) : (
                      "Resultados aún no publicados"
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="small muted" style={{ marginTop: "var(--space-3)" }}>
              La hora de partida corresponde a la registrada en la planilla de cronometraje (hora de Bolivia).
            </p>
          </div>
        </section>

        <section aria-labelledby="cat-title">
          <h2 id="cat-title" className="subhead">
            Categorías
          </h2>
          <div className="rtable-wrap" style={{ display: "block", maxWidth: 680 }}>
            <table className="rtable">
              <caption className="visually-hidden">Categorías por edad de los 5K</caption>
              <thead>
                <tr>
                  <th scope="col">Categoría</th>
                  <th scope="col">Edades</th>
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.label}</td>
                    <td>{c.ageLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted" style={{ marginTop: "var(--space-3)", maxWidth: 680 }}>
            Las categorías corresponden a los 5K y se clasifican por separado para mujeres y hombres. Los rangos se transcriben tal como figuran en la planilla oficial; la
            asignación de cada atleta es la registrada por la organización.
          </p>
        </section>

        <section className="about" aria-labelledby="cause-title">
          <div className="partner__logo" style={{ height: 72 }}>
            <Image src="/branding/operacion-sonrisa-bolivia.png" alt="Fundación Operación Sonrisa Bolivia" width={1200} height={246} sizes="360px" />
          </div>
          <div className="prose">
            <h2 id="cause-title" style={{ fontSize: "var(--text-xl)" }}>
              Por qué corrimos
            </h2>
            <p>
              Operación Sonrisa es una organización médica sin fines de lucro que brinda cirugías seguras y gratuitas a
              personas con labio y paladar fisurado. Esta carrera benéfica, organizada por estudiantes del {EVENT.organizer},
              apoyó la labor de la {EVENT.beneficiary}.
            </p>
            <p>
              <Link href="/resultados" className="link-arrow">
                Ver resultados <Icon name="arrowRight" size="s" />
              </Link>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
