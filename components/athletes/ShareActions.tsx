"use client";

/**
 * Sharing, WhatsApp first (most used in Bolivia), then Facebook, then copy link.
 * Secondary buttons: the page's yellow element is the certificate download.
 * Under 760px the bar sticks to the bottom of the screen.
 */
import { useEffect, useState } from "react";
import { Icon } from "@/components/ops/Icon";

export function ShareActions({ url, message }: { url: string; message: string }) {
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 2600);
    return () => clearTimeout(t);
  }, [note]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setNote("Enlace copiado");
    } catch {
      setNote("No se pudo copiar. Copia el enlace desde la barra de direcciones.");
    }
  };

  return (
    <div className="share" role="group" aria-label="Compartir tu resultado">
      <a className="ops-btn ops-btn--secondary" href={`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`} target="_blank" rel="noopener noreferrer">
        <Icon name="message" />
        <span>WhatsApp</span>
      </a>
      <a className="ops-btn ops-btn--secondary share__more" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
        <Icon name="share" />
        <span>Facebook</span>
      </a>
      <button type="button" className="ops-btn ops-btn--ghost" onClick={copy}>
        <Icon name="link" />
        <span>Copiar enlace</span>
      </button>
      <span className="share__note body-sm" role="status" aria-live="polite">
        {note}
      </span>
    </div>
  );
}
