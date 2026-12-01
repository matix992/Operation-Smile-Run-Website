import type { Metadata } from "next";
import Link from "next/link";
import { SectionTitle } from "@/components/ui/SmileArc";
import { EVENT, PRIVACY } from "@/config/event";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos publicamos en los resultados y cómo protegemos a participantes menores de edad.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacyPage() {
  return (
    <>
      <div className="page-head">
        <div className="container">
          <SectionTitle as="h1" className="page-head__title">
            Privacidad
          </SectionTitle>
        </div>
      </div>
      <div className="container" style={{ paddingBlock: "var(--space-7) var(--space-8)" }}>
        <div className="prose">
          <p className="lead">
            Este sitio publica los resultados de la {EVENT.name}. Solo mostramos la información necesaria para consultar un
            resultado.
          </p>
          <h2>Qué publicamos</h2>
          <ul>
            <li>Nombre del atleta (o una versión abreviada, ver abajo), número de dorsal, distancia, género y categoría.</li>
            <li>Tiempos, ritmo, posiciones y podios calculados a partir de la planilla de cronometraje.</li>
            <li>El club o equipo declarado, solo para atletas de categorías de personas adultas.</li>
          </ul>
          <h2>Qué no publicamos</h2>
          <p>
            Nunca publicamos fechas de nacimiento, documentos de identidad, direcciones, teléfonos, correos electrónicos,
            contactos de emergencia, información médica ni datos de pago. Las planillas originales no se publican.
          </p>
          <h2>Participantes menores de edad</h2>
          {PRIVACY.minorsPublicationAuthorized ? (
            <p>La organización confirmó la autorización para publicar los resultados de todas las categorías.</p>
          ) : (
            <p>
              La categoría Juvenil (15 a 19 años) puede incluir menores de edad. Mientras la organización no confirme la
              autorización de publicación, en esa categoría mostramos solo el primer nombre y las iniciales, no mostramos el
              club, no generamos vistas previas personalizadas para redes sociales, no ofrecemos certificados descargables y
              pedimos a los buscadores que no indexen esas páginas.
            </p>
          )}
          <h2>Buscadores</h2>
          <p>
            {PRIVACY.indexAthletePages
              ? "Las páginas individuales de resultados pueden aparecer en buscadores."
              : "Pedimos a los buscadores que no indexen las páginas individuales de resultados."}
          </p>
          <h2>Solicitudes de corrección y contacto</h2>
          <p>
            Los mensajes enviados desde el formulario de contacto se usan solo para responder y revisar la solicitud. No se
            publican. Si quieres corregir o retirar tu resultado, <Link href="/contacto?tipo=correccion">envía una solicitud</Link>.
          </p>
          <h2>Cookies</h2>
          <p>Este sitio no usa cookies de seguimiento ni herramientas de analítica de terceros.</p>
          <p className="small muted">Responsable: {EVENT.organizer}.</p>
        </div>
      </div>
    </>
  );
}
