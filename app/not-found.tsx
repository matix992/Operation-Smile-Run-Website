import Link from "next/link";
import { AthleteSearch } from "@/components/ui/AthleteSearch";

export default function NotFound() {
  return (
    <div className="container" style={{ paddingBlock: "var(--space-8)" }}>
      <div className="empty" style={{ maxWidth: 640, marginInline: "auto" }}>
        <h1 className="empty__title" style={{ fontSize: "var(--text-xl)" }}>
          No encontramos esta página
        </h1>
        <p>Es posible que el enlace esté incompleto o que el resultado haya cambiado. Busca al atleta por nombre o dorsal:</p>
        <div style={{ width: "100%", maxWidth: 420, textAlign: "left" }}>
          <AthleteSearch />
        </div>
        <Link href="/resultados" className="btn btn--secondary">
          Ver todos los resultados
        </Link>
      </div>
    </div>
  );
}
