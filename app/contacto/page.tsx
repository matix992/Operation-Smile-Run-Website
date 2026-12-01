import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ui/ContactForm";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SmileArc";
import { EVENT, getRaceConfig } from "@/config/event";
import { CORRECTION_TYPES, deliveryMode, formToken } from "@/lib/contact/contact";
import { entryName } from "@/lib/data/labels";
import { getEntry } from "@/lib/data/results";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contacto y correcciones",
  description: "Solicita la corrección de un resultado o escribe a la organización.",
  alternates: { canonical: "/contacto" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ContactPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const entry = one(sp.entrada) ? getEntry(one(sp.entrada)!) : undefined;
  const type = one(sp.tipo) === "correccion" || entry ? "correccion" : "contacto";
  const mode = deliveryMode();
  const { contact } = EVENT;
  const channels = [
    contact.email ? { label: contact.email, href: `mailto:${contact.email}`, icon: "mail" as const } : null,
    contact.whatsapp ? { label: `WhatsApp ${contact.whatsapp}`, href: `https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`, icon: "whatsapp" as const } : null,
    contact.instagram ? { label: `Instagram @${contact.instagram}`, href: `https://instagram.com/${contact.instagram}`, icon: "link" as const } : null,
  ].filter(Boolean) as { label: string; href: string; icon: "mail" | "whatsapp" | "link" }[];

  const sent = one(sp.enviado) === "1";
  // Never echo URL text into the page: only a fixed message is shown.
  const errorMsg = one(sp.error) ? "No pudimos enviar tu solicitud. Revisa los datos e inténtalo de nuevo." : null;

  return (
    <>
      <div className="page-head">
        <div className="container">
          <SectionTitle as="h1" className="page-head__title">
            Contacto y correcciones
          </SectionTitle>
          <p className="page-head__sub">
            ¿Tu nombre, dorsal, categoría o tiempo no son correctos? Envíanos una solicitud. La organización la revisa antes de
            modificar cualquier resultado.
          </p>
        </div>
      </div>
      <div className="container info-grid" style={{ paddingBlock: "var(--space-7) var(--space-8)" }}>
        <section aria-label="Formulario">
          {sent ? (
            <p className="notice notice--success" role="status">
              <Icon name="check" size="s" />
              <span>Recibimos tu solicitud. Gracias.</span>
            </p>
          ) : null}
          {errorMsg ? (
            <p className="notice notice--error" role="alert" style={{ marginBottom: "var(--space-4)" }}>
              <Icon name="alert" size="s" />
              <span>{errorMsg}</span>
            </p>
          ) : null}
          {mode !== "none" && !sent ? (
            <ContactForm
              token={formToken()}
              initialType={type}
              entry={entry ? { id: entry.entryId, bib: entry.bib, label: `${entryName(entry)} · dorsal ${entry.bib} · ${getRaceConfig(entry.raceId)?.name}` } : null}
              correctionTypes={CORRECTION_TYPES}
            />
          ) : null}
          {mode === "none" ? (
            <div className="notice notice--warning">
              <Icon name="alert" size="s" />
              <span>
                El formulario en línea aún no está habilitado.{" "}
                {channels.length
                  ? "Mientras tanto, escríbenos por los canales oficiales indicados."
                  : "La organización publicará aquí sus canales de contacto oficiales."}
              </span>
            </div>
          ) : null}
        </section>
        <aside aria-labelledby="channels-title">
          <h2 id="channels-title" className="subhead">
            Antes de escribir
          </h2>
          <ul className="prose" style={{ paddingLeft: "1.2em" }}>
            <li>
              Busca tu resultado en <Link href="/resultados">Resultados</Link> y usa el botón “Solicitar corrección de resultado”
              de tu página: así la solicitud llega asociada a tu dorsal.
            </li>
            <li>Las solicitudes no cambian los resultados automáticamente.</li>
            <li>Tus datos se usan solo para responderte. No se publican.</li>
          </ul>
          {channels.length ? (
            <>
              <h2 className="subhead" style={{ marginTop: "var(--space-6)" }}>
                Canales oficiales
              </h2>
              <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "var(--space-2)" }}>
                {channels.map((c) => (
                  <li key={c.href}>
                    <a className="btn btn--secondary" href={c.href} rel="noopener noreferrer">
                      <Icon name={c.icon} size="s" /> {c.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <p className="small muted" style={{ marginTop: "var(--space-5)" }}>
            Organiza: {EVENT.organizer}.
          </p>
        </aside>
      </div>
    </>
  );
}
