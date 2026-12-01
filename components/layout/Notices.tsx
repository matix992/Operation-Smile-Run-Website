import { Chip } from "@/components/ops/ops";
import { EVENT } from "@/config/event";
import { isSampleData } from "@/lib/data/results";

/**
 * Status lines under a page head. Deliberately quiet (outline chip, muted
 * text): a yellow banner would take the screen's one yellow element away from
 * the bib or the primary button.
 */
export function Notices({ provisional = true, awards = false }: { provisional?: boolean; awards?: boolean }) {
  const sample = isSampleData();
  const showProvisional = provisional && EVENT.publicationStatus !== "official";
  if (!sample && !showProvisional && !awards) return null;
  return (
    <div className="notices">
      {sample ? (
        <p className="notice" role="note">
          <Chip tone="outline">Datos de ejemplo</Chip>
          <span>Corredores ficticios para revisar el diseño. No son resultados reales.</span>
        </p>
      ) : null}
      {showProvisional ? (
        <p className="notice" role="note">
          <Chip tone="outline">Provisional</Chip>
          <span>
            {awards
              ? "Resultados y premiación provisionales: pueden cambiar hasta que la organización los confirme."
              : "Resultados provisionales: pueden cambiar hasta que la organización los confirme."}
          </span>
        </p>
      ) : null}
    </div>
  );
}
