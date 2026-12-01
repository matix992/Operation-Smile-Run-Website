import Link from "next/link";
import { EVENT } from "@/config/event";
import { Icon } from "./Icon";

/** Shown while the organizer has not confirmed the classification as official. */
export function ProvisionalNotice({ inline = false }: { inline?: boolean }) {
  if (EVENT.publicationStatus === "official") return null;
  const body = (
    <p className="notice" role="note">
      <Icon name="info" size="s" />
      <span>
        Resultados publicados a partir de la planilla de cronometraje de {EVENT.timingProvider.name}. Están pendientes de
        confirmación oficial por la organización. ¿Encontraste un error?{" "}
        <Link href="/contacto?tipo=correccion">Solicita una corrección</Link>.
      </span>
    </p>
  );
  if (inline) return body;
  return (
    <div className="ribbon">
      <div className="container">{body}</div>
    </div>
  );
}
