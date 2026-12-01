import type { Metadata } from "next";
import Image from "next/image";
import { PageHead } from "@/components/layout/PageHead";
import { Col, Grid, Section } from "@/components/layout/primitives";
import { Button, DuoHeadline, ImpactStat } from "@/components/ops/ops";
import { CAUSE, EVENT } from "@/config/event";
import { getRaces, raceCounts } from "@/lib/data/results";

export const metadata: Metadata = {
  title: "La causa",
  description: `¿Por qué corremos? La ${EVENT.campaignName} apoya a la ${EVENT.beneficiary} y sus cirugías gratuitas para niños con labio y paladar fisurado.`,
  alternates: { canonical: "/la-causa" },
  openGraph: { title: `¿Por qué corremos? · ${EVENT.campaignName}`, url: "/la-causa" },
};

export default function CausePage() {
  const counts = getRaces().map((r) => ({ ...raceCounts(r.config.raceId), meters: r.config.distanceMeters }));
  const runners = counts.reduce((s, c) => s + c.started, 0);
  const km = Math.round(counts.reduce((s, c) => s + (c.finished * c.meters) / 1000, 0));

  return (
    <>
      {/* TODO(organizer): duotone runner photo behind this head (no children's faces without written consent). */}
      <PageHead serif="¿Por qué" display="corremos?" grain>
        Corremos para apoyar a la {EVENT.beneficiary} y sus cirugías gratuitas para niños con labio y paladar fisurado.
      </PageHead>

      {/* Reading block on Crema */}
      <Section ground="crema" labelledBy="historia-title">
        <Grid>
          <Col span={7}>
            <DuoHeadline as="h2" size="md" serif="Una" display="sonrisa" id="historia-title" />
            {/* TODO(organizer): replace with the foundation's approved story. Only general, verifiable facts are used here. */}
            <div className="prose body-lg causa__story">
              <p>
                Operación Sonrisa es una organización médica sin fines de lucro que brinda cirugías seguras y gratuitas a personas que nacen con labio o paladar fisurado.
              </p>
              <p>
                Un labio o paladar fisurado puede hacer más difícil comer, hablar y sonreír. Una cirugía a tiempo cambia eso, y cambia la vida de una familia entera.
              </p>
              <p>
                Cada persona que cruzó la meta el {EVENT.dateShort} en {EVENT.city} corrió también por esos niños. Gracias por ser parte.
              </p>
            </div>
            {CAUSE.donatedPercent != null ? (
              <p className="cause__figure causa__figure">
                <span className="num-hero">{CAUSE.donatedPercent}%</span>
                <span className="body-sm">de lo recaudado va para Operación Sonrisa.</span>
              </p>
            ) : null}
            {CAUSE.quote ? (
              <blockquote className="serif-md causa__quote">
                “{CAUSE.quote.text}”
                <footer className="body-sm muted">{CAUSE.quote.author}</footer>
              </blockquote>
            ) : null}
            <div className="causa__actions">
              {CAUSE.donateUrl ? (
                <Button href={CAUSE.donateUrl} external>
                  Donar
                </Button>
              ) : null}
              <Button variant={CAUSE.donateUrl ? "secondary" : "primary"} href={CAUSE.foundationUrl} external>
                Conoce Operación Sonrisa
              </Button>
            </div>
          </Col>
          <Col span={4} start={9}>
            <div className="causa__logo">
              <Image src="/branding/operacion-sonrisa-bolivia.png" alt={EVENT.beneficiary} width={1200} height={246} sizes="(max-width: 759px) 90vw, 360px" />
            </div>
          </Col>
        </Grid>
      </Section>

      <Section ground="band" labelledBy="juntos-title">
        <DuoHeadline as="h2" size="md" serif="Juntos," display="sumamos" id="juntos-title" />
        <div className="impact-row">
          <ImpactStat value={runners.toLocaleString("es-BO")} label="Corredores" />
          <ImpactStat value={km.toLocaleString("es-BO")} label="Km recorridos juntos" />
          {CAUSE.raisedBs != null ? <ImpactStat value={`Bs ${CAUSE.raisedBs.toLocaleString("es-BO")}`} label="Recaudados" /> : null}
          {CAUSE.surgeries != null ? <ImpactStat value={CAUSE.surgeries.toLocaleString("es-BO")} label="Sonrisas" note="cirugías gratuitas para niños" /> : null}
        </div>
      </Section>
    </>
  );
}
