"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Sharing: WhatsApp (most used in Bolivia), native share sheet, copy link,
 * Facebook and email. Every option is a real link or a working action.
 */
export function ShareActions({ url, message, subject }: { url: string; message: string; subject: string }) {
  const [canShare, setCanShare] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const full = `${message} ${url}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setToast("Enlace copiado");
    } catch {
      // Fallback for browsers without async clipboard permission
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      setToast(ok ? "Enlace copiado" : "No se pudo copiar. Copia el enlace desde la barra de direcciones.");
    }
  };

  return (
    <div>
      <div className="share">
        <a className="btn btn--primary" href={`https://wa.me/?text=${encodeURIComponent(full)}`} target="_blank" rel="noopener noreferrer">
          <Icon name="whatsapp" size="s" /> WhatsApp
        </a>
        {canShare ? (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => navigator.share({ title: subject, text: message, url }).catch(() => undefined)}
          >
            <Icon name="share" size="s" /> Compartir
          </button>
        ) : null}
        <button type="button" className="btn btn--secondary" onClick={copy}>
          <Icon name="link" size="s" /> Copiar enlace
        </button>
        <a className="btn btn--secondary" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
          <Icon name="facebook" size="s" /> Facebook
        </a>
        <a className="btn btn--secondary" href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(full)}`}>
          <Icon name="mail" size="s" /> Correo
        </a>
      </div>
      <div role="status" aria-live="polite">
        {toast ? <div className="toast">{toast}</div> : null}
      </div>
    </div>
  );
}
