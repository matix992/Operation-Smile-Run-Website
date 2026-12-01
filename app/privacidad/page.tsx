import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";
import { Section } from "@/components/layout/primitives";
import { CATEGORIES, EVENT, PRIVACY } from "@/config/event";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos publicamos en los resultados y cómo cuidamos a quienes corren siendo menores de edad.",
  alternates: { canonical: "/privacidad" },
  openGraph: { title: "Privacidad · Carrera Operación Sonrisa 2026", url: "/privacidad" },
};

export default function PrivacyPage() {
  const minors = CATEGORIES.filter((c) => PRIVACY.restrictedCategories.includes(c.id))
    .map((c) => `${c.label} (${c.ageLabel})`)
    .join(" y ");
  return (
    <>
      <PageHead serif="Tus" display="datos">
        Publicamos solo lo necesario para que encuentres tu resultado.
      </PageHead>
      <Section ground="crema" label="Aviso de privacidad">
        <div className="prose legal">
          <h2 className="display-sm">Qué publicamos</h2>
          <p>Nombre (o una versión abreviada, ver abajo), dorsal, distancia, Damas o Varones, categoría, tiempos, ritmo, puestos y podios calculados a partir de la planilla de cronometraje.</p>
          <h2 className="display-sm">Qué no publicamos</h2>
          <p>Fechas de nacimiento, documentos, direcciones, teléfonos, correos, contactos de emergencia, información médica ni datos de pago. Las planillas originales no se publican.</p>
          <h2 className="display-sm">Menores de edad</h2>
          {PRIVACY.minorsPublicationAuthorized ? (
            <p>La organización confirmó la autorización para publicar los resultados de todas las categorías.</p>
          ) : (
            <p>
              Las categorías {minors} incluyen menores de edad. Hasta que la organización confirme la autorización, en ellas mostramos solo el primer nombre y las iniciales, no generamos vistas previas para redes ni certificados, y pedimos a los buscadores que no indexen esas páginas.
            </p>
          )}
          <h2 className="display-sm">Buscadores</h2>
          <p>{PRIVACY.indexAthletePages ? "Las páginas de cada corredor pueden aparecer en buscadores." : "Pedimos a los buscadores que no indexen las páginas de cada corredor."}</p>
          <h2 className="display-sm">Correcciones</h2>
          <p>
            Los mensajes del formulario se usan solo para responder y revisar tu solicitud. Si quieres corregir o retirar tu resultado,{" "}
            <Link className="ops-link" href="/contacto?tipo=correccion">
              solicita una corrección
            </Link>
            .
          </p>
          <h2 className="display-sm">Cookies</h2>
          <p>Este sitio no usa cookies de seguimiento ni analítica de terceros.</p>
          <p className="body-sm muted">Responsable: {EVENT.organizer}.</p>
        </div>
      </Section>
    </>
  );
}
