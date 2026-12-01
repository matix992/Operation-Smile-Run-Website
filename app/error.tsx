"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="l-section page-head page-head--lg">
      <div className="l-container">
        <h1 className="ops-duo ops-duo--lg">
          <span className="ops-duo__serif">Ups,</span> <span className="ops-duo__display">algo falló</span>
        </h1>
        <p className="lede">No pudimos cargar esta página. Revisa tu conexión e inténtalo de nuevo.</p>
        <div className="notfound__action">
          <button type="button" className="ops-btn ops-btn--secondary" onClick={reset}>
            <span>Reintentar</span>
          </button>
          <Link href="/" className="ops-btn ops-btn--ghost">
            <span>Ir al inicio</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
