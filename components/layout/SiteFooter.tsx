import Link from "next/link";
import Image from "next/image";
import { EVENT } from "@/config/event";
import { formatEventDate } from "@/lib/formatting/dates";

export function SiteFooter() {
  const { contact } = EVENT;
  const hasContact = contact.email || contact.instagram || contact.whatsapp;
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Image src="/branding/operation-smile-ccs.png" alt="Operation Smile CCS" width={739} height={261} sizes="114px" />
          <p>
            {EVENT.name}. Organizada por el {EVENT.organizer} ({EVENT.organizerSchool}) a beneficio de la {EVENT.beneficiary}.
          </p>
        </div>
        <nav aria-label="Pie de página">
          <h2>Navegación</h2>
          <ul>
            <li><Link href="/resultados">Resultados</Link></li>
            <li><Link href="/premiacion">Premiación</Link></li>
            <li><Link href="/evento">Información del evento</Link></li>
            <li><Link href="/contacto">Contacto y correcciones</Link></li>
            <li><Link href="/privacidad">Privacidad</Link></li>
          </ul>
        </nav>
        <div>
          <h2>El evento</h2>
          <ul>
            <li>{formatEventDate(EVENT.date)}</li>
            <li>{EVENT.venue}, {EVENT.venueArea}</li>
            <li>{EVENT.city}, {EVENT.country}</li>
          </ul>
        </div>
        <div>
          <h2>Créditos</h2>
          <ul>
            <li>Organiza: {EVENT.organizer}</li>
            <li>A beneficio de: {EVENT.beneficiary}</li>
            <li>Cronometraje: {EVENT.timingProvider.name}</li>
            {hasContact ? (
              <>
                {contact.email ? <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li> : null}
                {contact.instagram ? <li><a href={`https://instagram.com/${contact.instagram}`} rel="noopener noreferrer">Instagram @{contact.instagram}</a></li> : null}
              </>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="container site-footer__legal">
        <span>© {EVENT.edition} {EVENT.organizer}</span>
        <Link href="/privacidad">Aviso de privacidad</Link>
      </div>
    </footer>
  );
}
