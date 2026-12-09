"use client";

/**
 * "Tu logro, para siempre": the runner's certificate (A4 PDF) and Instagram
 * Story (1080×1920 PNG), with previews, an enlarged view, downloads and native
 * sharing. Everything printed comes from the server (lib/exports): this
 * component only knows the entry ID and the result fingerprint it was rendered
 * with, and checks that every file it receives is for that entry and that
 * fingerprint (X-Export-Entry / X-Export-Fingerprint), so a file from another
 * runner or from an older result is never offered.
 *
 * Sharing: Web Share API with a PNG file, only where `navigator.canShare({ files })`
 * says it works. The Story is fetched before the tap (when the card nears the
 * viewport) so the share sheet opens inside the user's gesture. Instagram has
 * no supported web way to open its Story editor with an image attached (its
 * "Sharing to Stories" needs a native app and a Meta app ID), so the fallback
 * is the download plus a plain link to Instagram and the manual steps.
 *
 * Without JavaScript the download links still work (plain URLs with
 * `descargar=1`).
 */
import { useCallback, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { Icon } from "@/components/ops/Icon";

export type ExportSectionProps = {
  entryId: string;
  fingerprint: string;
  /** Spoken name for alt text (the public display name). */
  name: string;
  bib: string;
  distanceLabel: string;
  podium: { position: 1 | 2 | 3; label: string } | null;
  provisional: boolean;
  certificateFilename: string;
  storyFilename: string;
};

type Phase = "idle" | "loading" | "ready" | "error";
type Status = { phase: Phase; text: string | null };

const MSG = {
  certLoading: "Generando certificado...",
  certReady: "Tu certificado está listo.",
  certError: "No pudimos generar tu certificado. Inténtalo nuevamente.",
  storyLoading: "Preparando tu historia...",
  storyReady: "Tu historia está lista para compartir.",
  storySaved: "Tu historia está lista. Búscala en tus descargas.",
  storyError: "No pudimos preparar tu historia. Inténtalo nuevamente.",
  storyTapAgain: "Tu historia está lista para compartir. Toca «Compartir historia» otra vez.",
  stale: "Los resultados se actualizaron. Recarga la página para obtener la versión vigente.",
};

class StaleExport extends Error {}

/** Fetch one export and check it is the expected entry, revision and type. */
async function fetchExport(url: string, entryId: string, fingerprint: string, type: string, signal: AbortSignal): Promise<Blob> {
  const res = await fetch(url, { signal, credentials: "same-origin" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (res.headers.get("X-Export-Entry") !== entryId) throw new Error("export for another entry");
  if (res.headers.get("X-Export-Fingerprint") !== fingerprint) throw new StaleExport();
  const blob = await res.blob();
  if (!blob.size || !blob.type.startsWith(type)) throw new Error("unexpected export body");
  return blob;
}

const isAbort = (err: unknown) => err instanceof DOMException && err.name === "AbortError";

export function ExportSection(p: ExportSectionProps) {
  const v = encodeURIComponent(p.fingerprint);
  const base = encodeURIComponent(p.entryId);
  const url = {
    certPdf: `/api/certificado/${base}?formato=pdf&v=${v}`,
    certPng: `/api/certificado/${base}?formato=png&v=${v}`,
    story: `/api/historia/${base}?v=${v}`,
  };

  const [cert, setCert] = useState<Status>({ phase: "idle", text: null });
  const [story, setStory] = useState<Status>({ phase: "idle", text: null });
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
  const [modal, setModal] = useState<null | "certificado" | "historia">(null);
  // The control that opened the dialog: Safari does not focus buttons on click, so document.activeElement is not enough.
  const opener = useRef<HTMLElement | null>(null);
  const openModal = (kind: "certificado" | "historia", el: HTMLElement) => {
    opener.current = el;
    setModal(kind);
  };
  const [previewRetry, setPreviewRetry] = useState({ certificado: 0, historia: 0 });
  const [previewFailed, setPreviewFailed] = useState({ certificado: false, historia: false });

  const certPreviewFailed = useCallback(() => setPreviewFailed((s) => ({ ...s, certificado: true })), []);
  const storyPreviewFailed = useCallback(() => setPreviewFailed((s) => ({ ...s, historia: true })), []);

  // Blobs and jobs belong to this entry + fingerprint only (the page keys this component by both).
  const abort = useRef(new AbortController());
  const jobs = useRef(new Map<string, Promise<Blob>>());
  const blobs = useRef(new Map<string, Blob>());
  const objectUrls = useRef<string[]>([]);
  const storyCard = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctrl = abort.current;
    const urls = objectUrls.current;
    return () => {
      ctrl.abort();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Actual file-sharing support, not just URL sharing.
  useEffect(() => {
    try {
      const probe = new File([new Uint8Array([137, 80, 78, 71])], "historia.png", { type: "image/png" });
      const ok = typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] });
      setCanShareFiles(ok);
      setShowFallback(!ok);
    } catch {
      setShowFallback(true);
    }
  }, []);

  /** One request per file, however many clicks. */
  const get = useCallback(
    (key: string, src: string, type: string): Promise<Blob> => {
      const done = blobs.current.get(key);
      if (done) return Promise.resolve(done);
      let job = jobs.current.get(key);
      if (!job) {
        job = fetchExport(src, p.entryId, p.fingerprint, type, abort.current.signal)
          .then((b) => {
            blobs.current.set(key, b);
            return b;
          })
          .finally(() => jobs.current.delete(key));
        jobs.current.set(key, job);
      }
      return job;
    },
    [p.entryId, p.fingerprint],
  );
  const getStory = useCallback(() => get("historia", url.story, "image/png"), [get, url.story]);

  // Prepare the Story before the tap, where sharing is possible (keeps the user activation).
  useEffect(() => {
    const el = storyCard.current;
    if (!canShareFiles || !el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          io.disconnect();
          getStory().catch(() => {});
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [canShareFiles, getStory]);

  const save = (blob: Blob, filename: string) => {
    const href = URL.createObjectURL(blob);
    objectUrls.current.push(href);
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Some browsers read the URL after click() returns.
    setTimeout(() => {
      URL.revokeObjectURL(href);
      objectUrls.current = objectUrls.current.filter((u) => u !== href);
    }, 60_000);
  };

  const failText = (err: unknown, generic: string) => (err instanceof StaleExport ? MSG.stale : generic);

  const downloadCertificate = async (ev: MouseEvent<HTMLAnchorElement>) => {
    ev.preventDefault();
    if (cert.phase === "loading") return;
    setCert({ phase: "loading", text: MSG.certLoading });
    try {
      const blob = await get("certificado-pdf", url.certPdf, "application/pdf");
      save(blob, p.certificateFilename);
      setCert({ phase: "ready", text: MSG.certReady });
    } catch (err) {
      if (isAbort(err)) return;
      setCert({ phase: "error", text: failText(err, MSG.certError) });
    }
  };

  const downloadStory = async (ev?: MouseEvent<HTMLAnchorElement>) => {
    ev?.preventDefault();
    if (story.phase === "loading") return;
    setStory({ phase: "loading", text: MSG.storyLoading });
    try {
      const blob = await getStory();
      save(blob, p.storyFilename);
      setStory({ phase: "ready", text: MSG.storySaved });
    } catch (err) {
      if (isAbort(err)) return;
      setStory({ phase: "error", text: failText(err, MSG.storyError) });
    }
  };

  const shareStory = async () => {
    if (story.phase === "loading") return;
    let blob = blobs.current.get("historia");
    let waited = false;
    if (!blob) {
      setStory({ phase: "loading", text: MSG.storyLoading });
      try {
        blob = await getStory();
        waited = true;
      } catch (err) {
        if (isAbort(err)) return;
        setStory({ phase: "error", text: failText(err, MSG.storyError) });
        setShowFallback(true);
        return;
      }
    }
    const file = new File([blob], p.storyFilename, { type: "image/png" });
    if (!navigator.canShare?.({ files: [file] })) {
      setShowFallback(true);
      setStory({ phase: "ready", text: MSG.storyReady });
      return;
    }
    try {
      await navigator.share({ files: [file] });
      // The sheet closed with a destination chosen; that does not mean the Story was published.
      setStory({ phase: "idle", text: null });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "AbortError") {
        setStory({ phase: "idle", text: null }); // the user cancelled: not an error
      } else if (name === "NotAllowedError" && waited) {
        setStory({ phase: "ready", text: MSG.storyTapAgain }); // the wait used up the tap; the file is ready now
      } else {
        setShowFallback(true);
        setStory({ phase: "error", text: "No pudimos abrir el menú para compartir. Descarga tu historia y compártela desde Instagram." });
      }
    }
  };

  const podiumText = p.podium ? `Certificado de podio · ${p.podium.position}.° ${p.podium.label}` : null;
  const certAlt = `${p.podium ? "Certificado de podio" : "Certificado de participación"} de ${p.name}, dorsal ${p.bib}, ${p.distanceLabel}.`;
  const storyAlt = `Historia de Instagram de ${p.name}, dorsal ${p.bib}, ${p.distanceLabel}${p.podium ? `, ${p.podium.position}.° ${p.podium.label}` : ""}.`;
  const src = (kind: "certificado" | "historia") => {
    const u = kind === "certificado" ? url.certPng : url.story;
    return previewRetry[kind] ? `${u}&intento=${previewRetry[kind]}` : u;
  };
  const retryPreview = (kind: "certificado" | "historia") => {
    setPreviewFailed((s) => ({ ...s, [kind]: false }));
    setPreviewRetry((s) => ({ ...s, [kind]: s[kind] + 1 }));
  };

  return (
    <div className="logro">
      {p.provisional ? <p className="logro__note body-sm">Los resultados y posiciones están sujetos a confirmación por parte de la organización.</p> : null}
      <div className="logro__cards">
        <article className="logro__card" aria-labelledby="logro-cert-title">
          <div className="logro__text">
            <h3 id="logro-cert-title" className="display-sm logro__title">
              Tu certificado
            </h3>
            {podiumText ? <span className="ops-chip ops-chip--outline logro__podium">{podiumText}</span> : null}
            <p className="body-sm muted">Descarga tu certificado personalizado de la Carrera Operación Sonrisa 2026.</p>
          </div>
          <Preview
            kind="certificado"
            src={src("certificado")}
            alt={certAlt}
            width={1685}
            height={1191}
            failed={previewFailed.certificado}
            onError={certPreviewFailed}
            onRetry={() => retryPreview("certificado")}
            onOpen={(el) => openModal("certificado", el)}
            errorText={MSG.certError}
          />
          <div className="logro__actions">
            <a
              className="ops-btn ops-btn--primary"
              href={`${url.certPdf}&descargar=1`}
              download={p.certificateFilename}
              onClick={downloadCertificate}
              aria-disabled={cert.phase === "loading" || undefined}
            >
              <Icon name="download" />
              <span>{cert.phase === "loading" ? "Generando..." : "Descargar certificado"}</span>
            </a>
            <button type="button" className="ops-btn ops-btn--secondary" onClick={(ev) => openModal("certificado", ev.currentTarget)} aria-haspopup="dialog">
              <Icon name="search" />
              <span>Ver certificado</span>
            </button>
          </div>
          <p className={`logro__status body-sm${cert.phase === "error" ? " logro__status--error" : ""}`} role="status" aria-live="polite">
            {cert.text}
          </p>
        </article>

        <article className="logro__card logro__card--story" aria-labelledby="logro-story-title" ref={storyCard}>
          <div className="logro__text">
            <h3 id="logro-story-title" className="display-sm logro__title">
              Comparte tu logro
            </h3>
            <p className="body-sm muted">Celebra tu participación y comparte tus resultados con el mundo.</p>
          </div>
          <Preview
            kind="historia"
            src={src("historia")}
            alt={storyAlt}
            width={1080}
            height={1920}
            failed={previewFailed.historia}
            onError={storyPreviewFailed}
            onRetry={() => retryPreview("historia")}
            onOpen={(el) => openModal("historia", el)}
            errorText={MSG.storyError}
          />
          <div className="logro__actions">
            {canShareFiles ? (
              <button type="button" className="ops-btn ops-btn--secondary" onClick={shareStory} aria-disabled={story.phase === "loading" || undefined}>
                <Icon name="share" />
                <span>Compartir historia</span>
              </button>
            ) : null}
            <a className="ops-btn ops-btn--secondary" href={`${url.story}&descargar=1`} download={p.storyFilename} onClick={downloadStory}>
              <Icon name="download" />
              <span>Descargar historia</span>
            </a>
          </div>
          <p className={`logro__status body-sm${story.phase === "error" ? " logro__status--error" : ""}`} role="status" aria-live="polite">
            {story.text}
          </p>
          {showFallback ? (
            <div className="logro__fallback">
              <p className="body-sm">
                <strong>Guarda tu historia y súbela a Instagram para compartir tu logro.</strong>
              </p>
              <ol className="logro__steps body-sm">
                <li>Descarga tu historia.</li>
                <li>Abre Instagram.</li>
                <li>Crea una nueva historia.</li>
                <li>Selecciona la imagen descargada.</li>
              </ol>
              <a className="ops-btn ops-btn--ghost" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">
                <Icon name="arrow" />
                <span>Abrir Instagram</span>
              </a>
            </div>
          ) : (
            <p className="body-sm muted logro__hint">Descarga tu historia y compártela desde Instagram.</p>
          )}
        </article>
      </div>

      <PreviewDialog
        open={modal != null}
        onClose={() => setModal(null)}
        openerRef={opener}
        title={modal === "historia" ? "Tu historia de Instagram" : p.podium ? "Tu certificado de podio" : "Tu certificado"}
        src={modal === "historia" ? src("historia") : src("certificado")}
        alt={modal === "historia" ? storyAlt : certAlt}
        tall={modal === "historia"}
        width={modal === "historia" ? 1080 : 1685}
        height={modal === "historia" ? 1920 : 1191}
        action={
          modal === "historia" ? (
            <a className="ops-btn ops-btn--secondary" href={`${url.story}&descargar=1`} download={p.storyFilename} onClick={downloadStory}>
              <Icon name="download" />
              <span>Descargar historia</span>
            </a>
          ) : (
            <a className="ops-btn ops-btn--primary" href={`${url.certPdf}&descargar=1`} download={p.certificateFilename} onClick={downloadCertificate}>
              <Icon name="download" />
              <span>Descargar certificado</span>
            </a>
          )
        }
        status={modal === "historia" ? story : cert}
      />
    </div>
  );
}

function Preview(props: {
  kind: "certificado" | "historia";
  src: string;
  alt: string;
  width: number;
  height: number;
  failed: boolean;
  errorText: string;
  onError: () => void;
  onRetry: () => void;
  onOpen: (el: HTMLElement) => void;
}) {
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const { onError } = props;
  // The <img> is server-rendered and may finish (or fail) before hydration, when React's handlers are not attached yet.
  useEffect(() => {
    const el = img.current;
    if (!el) return;
    if (el.complete && el.naturalWidth > 0) setLoaded(true);
    else if (el.complete && el.currentSrc) onError();
    else setLoaded(false);
  }, [props.src, onError]);
  if (props.failed) {
    return (
      <div className={`logro__preview logro__preview--${props.kind} logro__preview--failed`}>
        <p className="body-sm">{props.errorText}</p>
        <button type="button" className="ops-btn ops-btn--ghost" onClick={props.onRetry}>
          <span>Reintentar</span>
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      className={`logro__preview logro__preview--${props.kind}${loaded ? "" : " is-loading"}`}
      onClick={(ev) => props.onOpen(ev.currentTarget)}
      aria-label={`Ampliar vista previa. ${props.alt}`}
      aria-haspopup="dialog"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- server-rendered export (same file as the download); fixed size, scaled by CSS */}
      <img ref={img} src={props.src} alt="" width={props.width} height={props.height} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={props.onError} />
    </button>
  );
}

/** Enlarged preview: native modal <dialog> (focus kept inside, Escape closes), focus restored on close. */
function PreviewDialog(props: {
  open: boolean;
  onClose: () => void;
  /** The control that opened the dialog (focus returns there on close). */
  openerRef: RefObject<HTMLElement | null>;
  title: string;
  src: string;
  alt: string;
  tall: boolean;
  width: number;
  height: number;
  action: ReactNode;
  status: Status;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const titleId = useId();
  const { open, onClose, openerRef } = props;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = openerRef.current ?? document.activeElement;
      d.showModal();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open, openerRef]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const closed = () => {
      onClose();
      const el = opener.current;
      if (el instanceof HTMLElement) el.focus();
      opener.current = null;
    };
    d.addEventListener("close", closed);
    return () => d.removeEventListener("close", closed);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className={`logro__dialog${props.tall ? " logro__dialog--tall" : ""}`}
      aria-labelledby={titleId}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) ref.current?.close(); // click on the backdrop
      }}
    >
      {open ? (
        <div className="logro__dialog-body">
          <div className="logro__dialog-head">
            <h2 id={titleId} className="display-sm logro__title">
              {props.title}
            </h2>
            <button type="button" className="ops-btn ops-btn--ghost logro__close" onClick={() => ref.current?.close()} aria-label="Cerrar" autoFocus>
              <Icon name="close" />
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- same server-rendered export as the preview */}
          <img className="logro__dialog-img" src={props.src} alt={props.alt} width={props.width} height={props.height} />
          <div className="logro__actions">{props.action}</div>
          <p className={`logro__status body-sm${props.status.phase === "error" ? " logro__status--error" : ""}`} aria-live="polite">
            {props.status.text}
          </p>
        </div>
      ) : null}
    </dialog>
  );
}
