import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageHead } from "@/components/layout/PageHead";
import { Col, Grid, Section } from "@/components/layout/primitives";
import { Chip } from "@/components/ops/ops";
import { EVENT, getRaceConfig } from "@/config/event";
import { CORRECTION_TYPES, deliveryMode, formToken } from "@/lib/contact/contact";
import { entryName } from "@/lib/data/labels";
import { getEntry } from "@/lib/data/results";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contacto y correcciones",
  openGraph: { title: "Contacto y correcciones · Carrera Operación Sonrisa 2026", url: "/contacto" },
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
    contact.email ? { label: contact.email, href: `mailto:${contact.email}` } : null,
    contact.whatsapp ? { label: `WhatsApp ${contact.whatsapp}`, href: `https://wa.me/${contact.whatsapp.replace(/\D/g, "")}` } : null,
    contact.instagram ? { label: `Instagram @${contact.instagram}`, href: `https://instagram.com/${contact.instagram}` } : null,
  ].filter(Boolean) as { label: string; href: string }[];

  const sent = one(sp.enviado) === "1";
  // Never echo URL text into the page: only a fixed message is shown.
  const errorMsg = one(sp.error) ? "No pudimos enviar tu solicitud. Revisa los datos e inténtalo de nuevo." : null;

  return (
    <>
      <PageHead serif="¿Algo no está bien?" display="Escríbenos">
        ¿Tu nombre, dorsal, categoría o tiempo no son correctos? Envíanos una solicitud. La organización la revisa antes de cambiar cualquier resultado.
      </PageHead>
      <Section label="Formulario de contacto">
        <Grid>
          <Col span={7}>
            {sent ? (
              <p className="notice notice--success" role="status">
                <Chip tone="outline">Enviado</Chip>
                <span>Recibimos tu solicitud. Gracias.</span>
              </p>
            ) : null}
            {errorMsg ? (
              <p className="notice notice--error" role="alert">
                <Chip tone="danger">Error</Chip>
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
              <div className="prose">
                {entry ? (
                  <p className="notice">
                    <Chip tone="outline">Dorsal {entry.bib}</Chip>
                    <span>{entryName(entry)} · {getRaceConfig(entry.raceId)?.name}</span>
                  </p>
                ) : null}
                {/* TODO(organizer): confirm an official channel (EVENT.contact) or enable CONTACT_DELIVERY. */}
                <p className="body-lg">
                  El formulario en línea todavía no está habilitado.{" "}
                  {channels.length ? "Mientras tanto, escríbenos por los canales oficiales." : "Muy pronto publicaremos aquí los canales oficiales de la organización."}
                </p>
              </div>
            ) : null}
          </Col>
          <Col span={4} start={9}>
            <h2 className="label muted">Antes de escribir</h2>
            <ul className="prose body-sm aside-list">
              <li>
                Busca tu resultado en <Link className="ops-link" href="/resultados">Resultados</Link> y usa «Solicitar corrección» en tu página: así la solicitud llega con tu dorsal.
              </li>
              <li>Las solicitudes no cambian los resultados automáticamente.</li>
              <li>Usamos tus datos solo para responderte. No se publican.</li>
            </ul>
            {channels.length ? (
              <>
                <h2 className="label muted aside-title">Canales oficiales</h2>
                <ul className="aside-list">
                  {channels.map((c) => (
                    <li key={c.href}>
                      <a className="ops-link" href={c.href} rel="noopener noreferrer">
                        {c.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </Col>
        </Grid>
      </Section>
    </>
  );
}
