import type { Metadata } from "next";
import { PageHead } from "@/components/layout/PageHead";
import { Col, Grid, Photo, Section } from "@/components/layout/primitives";
import { Button, DuoHeadline } from "@/components/ops/ops";
import { CATEGORIES, EVENT, RACES } from "@/config/event";
import { getRaces } from "@/lib/data/results";
import { formatClock, formatEventDate } from "@/lib/formatting/dates";

export const metadata: Metadata = {
  title: "Evento",
  description: `Fecha, hora, partida, recorrido, categorías y kit de la ${EVENT.campaignName}.`,
  alternates: { canonical: "/evento" },
  openGraph: { title: `El evento · ${EVENT.campaignName}`, url: "/evento" },
};

export default function EventPage() {
  const start5k = getRaces().find((r) => r.config.raceId === "5k")?.stats.startTimeLocal;
  const facts = [
    { label: "Fecha", value: formatEventDate(EVENT.date) },
    { label: "Hora", value: EVENT.scheduledStart },
    { label: "Partida", value: EVENT.venue },
  ];
  const kit = ["Polera oficial", "Dorsal con chip", "Medalla finisher"];

  return (
    <>
      <PageHead serif="Fiesta" display="solidaria" grain>
        <dl className="facts-row">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="label muted">{f.label}</dt>
              <dd className="num-md">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="body-sm muted facts-note">
          {EVENT.venue}, {EVENT.venueArea}, {EVENT.city}.{start5k ? ` La partida de los 5K quedó registrada a las ${formatClock(start5k)}.` : ""}
        </p>
        <div className="facts-action">
          <Button variant="secondary" icon="arrow" href={EVENT.mapsUrl} external>
            Ver en el mapa
          </Button>
        </div>
      </PageHead>

      <Section labelledBy="recorrido-title">
        <Grid align="center">
          <Col span={5}>
            <DuoHeadline as="h2" size="md" serif="el" display="Recorrido" id="recorrido-title" />
            <ul className="legend">
              <li>
                <span className="legend__dot legend__dot--start" aria-hidden="true" /> Partida y meta · {EVENT.venue}
              </li>
              {[...RACES].sort((a, b) => b.distanceMeters - a.distanceMeters).map((r) => (
                <li key={r.raceId}>
                  <span className="legend__line" aria-hidden="true" /> {r.name} {r.raceId === "1.5k" ? "Niños" : ""}
                </li>
              ))}
            </ul>
          </Col>
          <Col span={7}>
            {/* TODO(organizer): route map image from the "el RECORRIDO" post (dark map, yellow line). Never redrawn here. */}
            <Photo ratio="4 / 3" />
          </Col>
        </Grid>
      </Section>

      <Section ground="sunken" labelledBy="categorias-title">
        <DuoHeadline as="h2" size="md" serif="Cate" display="gorías" id="categorias-title" />
        <div className="cat-table">
          <table className="ops-table">
            <caption className="visually-hidden">Categorías por distancia</caption>
            <thead>
              <tr>
                <th scope="col">Distancia</th>
                <th scope="col">Categoría</th>
                <th scope="col" className="r">
                  Edad
                </th>
              </tr>
            </thead>
            <tbody>
              {[...RACES].sort((a, b) => b.distanceMeters - a.distanceMeters).flatMap((r) =>
                CATEGORIES.filter((c) => r.categories.includes(c.id)).map((c) => (
                  <tr key={`${r.raceId}-${c.id}`}>
                    <td className="ops-num ops-num--cell">{r.name}</td>
                    <td className="ops-runner__name">{c.label}</td>
                    <td className="r ops-pace">{c.ageLabel}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
        <p className="body-sm muted cat-note">Cada categoría se premia por separado para Damas y Varones. Las edades son las de la planilla oficial de cronometraje.</p>
      </Section>

      <Section labelledBy="kit-title">
        <DuoHeadline as="h2" size="md" serif="Kit" display="oficial" id="kit-title" />
        {/* TODO(organizer): one duotone photo per kit item. */}
        <ol className="kit">
          {kit.map((k, i) => (
            <li key={k}>
              <span className="num-lg kit__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="display-sm">{k}</span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
