"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container" style={{ paddingBlock: "var(--space-8)" }}>
      <div className="empty" style={{ maxWidth: 640, marginInline: "auto" }}>
        <h1 className="empty__title" style={{ fontSize: "var(--text-xl)" }}>
          Algo salió mal
        </h1>
        <p>No pudimos cargar esta página. Revisa tu conexión e inténtalo de nuevo.</p>
        <div style={{ display: "flex", gap: "var(--space-3)", flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" className="btn btn--primary" onClick={reset}>
            Reintentar
          </button>
          <Link href="/" className="btn btn--secondary">
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
