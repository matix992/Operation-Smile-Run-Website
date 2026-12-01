import type { Metadata } from "next";
import { Section } from "@/components/layout/primitives";
import { DuoHeadline, SponsorStrip } from "@/components/ops/ops";
import { EVENT, SPONSORS } from "@/config/event";

export const metadata: Metadata = {
  title: "Auspiciadores",
  description: `Gracias a quienes hicieron posible la ${EVENT.campaignName}.`,
  alternates: { canonical: "/auspiciadores" },
  openGraph: { title: `Gracias a nuestros auspiciadores · ${EVENT.campaignName}`, url: "/auspiciadores" },
};

/** Crema theme, as the "Gracias, Tigo" posts. Logos are text placeholders until the files are supplied. */
export default function SponsorsPage() {
  const principal = SPONSORS.find((g) => g.label === "Auspiciador principal")?.items[0];
  const rest = SPONSORS.filter((g) => g.label !== "Auspiciador principal");
  return (
    <>
      <Section ground="crema" as="header" className="page-head page-head--lg">
        <DuoHeadline as="h1" size="lg" serif="Gracias a nuestros" display="auspiciadores" />
      </Section>

      {principal ? (
        <Section ground="crema" labelledBy="principal-title" className="sponsors-principal">
          <div className="principal">
            <span className="label">Auspiciador principal</span>
            <h2 id="principal-title" className="principal__name">
              {/* TODO(organizer): official Tigo logo file in /public/brand (never redrawn). */}
              {principal.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- sponsor logo used as supplied
                <img src={principal.logo} alt={principal.name} />
              ) : (
                <span className="principal__slot">{principal.name}</span>
              )}
            </h2>
            <p className="serif-sm">por sumarse a la Carrera Operación Sonrisa y correr con nosotros por más sonrisas.</p>
          </div>
        </Section>
      ) : null}

      <Section ground="crema" label="Organizan y auspician" className="sponsors-page">
        <SponsorStrip groups={rest} lead />
      </Section>
    </>
  );
}
