import type { Metadata } from "next";
import { Section } from "@/components/layout/primitives";
import { Button, DuoHeadline } from "@/components/ops/ops";
import { SearchBox } from "@/components/ops/SearchBox";

export const metadata: Metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NotFound() {
  return (
    <Section className="page-head page-head--lg">
      <DuoHeadline as="h1" size="lg" serif="Ups," display="Esta página no está" />
      <p className="lede">Puede que el enlace esté incompleto o que el resultado haya cambiado. Busca por nombre o número de dorsal.</p>
      <div className="notfound__search">
        <SearchBox size="lg" />
      </div>
      <div className="notfound__action">
        <Button variant="ghost" href="/resultados">
          Ver todos los resultados
        </Button>
      </div>
    </Section>
  );
}
