import { SmileArc } from "@/components/ui/SmileArc";

/** Race-bib graphic with the athlete's number (decorative; the bib is also stated in text). */
export function Bib({ number, race }: { number: string; race: string }) {
  return (
    <div className="bib" aria-hidden="true">
      <span className="bib__hole" />
      <span className="bib__hole" />
      <span className="bib__hole" />
      <span className="bib__hole" />
      <div className="bib__top">Operación Sonrisa · {race}</div>
      <div className="bib__num">{number}</div>
      <SmileArc className="bib__arc" />
    </div>
  );
}
