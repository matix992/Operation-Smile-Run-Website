import Link from "next/link";
import { Logo } from "@/components/ops/Logo";
import { SponsorStrip } from "@/components/ops/ops";
import { EVENT, SPONSORS } from "@/config/event";

/** Global footer (surface-sunken): the smile logo, SponsorStrip, links, timing credit, privacy note in caption. */
export function SiteFooter() {
  const { contact } = EVENT;
  return (
    <footer className="site-footer">
      <div className="l-container">
        <Link href="/" className="site-footer__brand ops-focus" aria-label={`${EVENT.mark} — inicio`}>
          <Logo className="site-footer__logo" />
        </Link>
        <SponsorStrip groups={SPONSORS} />
        <div className="site-footer__row">
          <nav aria-label="Pie de página">
            <ul className="site-footer__links">
              <li><Link href="/resultados">Resultados</Link></li>
              <li><Link href="/premiacion">Premiación</Link></li>
              <li><Link href="/la-causa">La causa</Link></li>
              <li><Link href="/evento">Evento</Link></li>
              <li><Link href="/auspiciadores">Auspiciadores</Link></li>
              <li><Link href="/contacto">Contacto y correcciones</Link></li>
              {contact.instagram ? (
                <li>
                  <a href={`https://instagram.com/${contact.instagram}`} rel="noopener noreferrer">
                    Instagram
                  </a>
                </li>
              ) : null}
            </ul>
          </nav>
          <p className="caption ops-muted site-footer__credit">
            {EVENT.campaignName} · {EVENT.city}, {EVENT.dateShort}. Con el {EVENT.organizer}, a beneficio de la {EVENT.beneficiary}. Cronometraje: {EVENT.timingProvider.name}.
          </p>
          <p className="caption ops-muted">
            Publicamos solo nombre, dorsal, categoría y tiempos. En las categorías con menores de edad mostramos el primer nombre y las iniciales.{" "}
            <Link href="/privacidad" className="ops-link">
              Privacidad
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
