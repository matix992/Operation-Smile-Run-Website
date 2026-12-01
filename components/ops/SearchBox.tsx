"use client";

/**
 * SearchBox (design-system/components/docs/SearchBox.md): name or bib across
 * all distances, suggestions from 2 characters (1 for a bib), up to 6 matches,
 * ↑/↓ to move, Enter to open, Esc to clear. The index is fetched once, lazily.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { parseQuery, searchKey, searchRecords, type SearchRecord } from "@/lib/search/search";

let indexPromise: Promise<SearchRecord[]> | null = null;
function loadIndex(): Promise<SearchRecord[]> {
  indexPromise ??= fetch("/api/indice-busqueda")
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<SearchRecord[]>;
    })
    .catch((e) => {
      indexPromise = null;
      throw e;
    });
  return indexPromise;
}

/** Underlines the matched start of each name word (accent-insensitive). */
function Highlight({ name, query }: { name: string; query: string }) {
  const tokens = parseQuery(query).tokens;
  if (!tokens.length) return <>{name}</>;
  return (
    <>
      {name.split(/(\s+)/).map((w, i) => {
        const k = searchKey(w);
        const t = k ? tokens.find((t) => k.startsWith(t)) : undefined;
        if (!t) return <span key={i}>{w}</span>;
        return (
          <span key={i}>
            <mark>{w.slice(0, t.length)}</mark>
            {w.slice(t.length)}
          </span>
        );
      })}
    </>
  );
}

export function SearchBox({
  size = "md",
  placeholder = "Busca por nombre o número de dorsal",
  label = "Buscar corredor por nombre o dorsal",
  autoFocus,
  onNavigate,
  className,
  describedBy,
}: {
  size?: "md" | "lg";
  placeholder?: string;
  label?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
  className?: string;
  describedBy?: string;
}) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [records, setRecords] = useState<SearchRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const ensureIndex = useCallback(() => {
    if (records || failed) return;
    loadIndex()
      .then(setRecords)
      .catch(() => setFailed(true));
  }, [records, failed]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
      ensureIndex();
    }
  }, [autoFocus, ensureIndex]);

  useEffect(() => {
    const onDoc = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, []);

  const term = q.trim();
  const isBib = /^#?\d+$/.test(term);
  const ready = isBib ? term.replace("#", "").length >= 1 : term.length >= 2;
  const hits = useMemo(() => (records && ready ? searchRecords(records, term, 6) : []), [records, ready, term]);
  const showList = open && ready;

  useEffect(() => setActive(0), [term]);

  const go = (r: SearchRecord) => {
    setOpen(false);
    setQ("");
    onNavigate?.();
    router.push(`/resultados/${r.id}`);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      if (hits.length) setActive((a) => Math.min(a + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const hit = hits[active];
      if (hit) go(hit);
      else if (term) {
        setOpen(false);
        onNavigate?.();
        router.push(`/resultados?q=${encodeURIComponent(term)}`);
      }
    } else if (e.key === "Escape") {
      if (showList) setOpen(false);
      else setQ("");
    }
  };

  const status = !ready
    ? ""
    : failed
      ? "No se pudo cargar el buscador. Revisa tu conexión."
      : !records
        ? "Cargando corredores…"
        : hits.length
          ? `${hits.length} ${hits.length === 1 ? "coincidencia" : "coincidencias"}. Usa las flechas y Enter para abrir.`
          : "Sin resultados. Prueba con tu número de dorsal.";

  return (
    <div ref={rootRef} className={["ops-search", size === "lg" && "ops-search--lg", className].filter(Boolean).join(" ")}>
      <label htmlFor={`${id}-input`} className="visually-hidden">
        {label}
      </label>
      <div className="ops-search__field">
        <Icon name="search" />
        <input
          ref={inputRef}
          id={`${id}-input`}
          className="ops-search__input"
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={q}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-describedby={describedBy}
          aria-activedescendant={showList && hits[active] ? `${listId}-${active}` : undefined}
          onFocus={() => {
            ensureIndex();
            setOpen(true);
          }}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            ensureIndex();
          }}
          onKeyDown={onKey}
        />
        {q ? (
          <button
            type="button"
            className="ops-search__clear ops-focus"
            aria-label="Borrar búsqueda"
            onClick={() => {
              setQ("");
              inputRef.current?.focus();
            }}
          >
            <Icon name="close" />
          </button>
        ) : null}
      </div>
      <div className="visually-hidden" role="status" aria-live="polite">
        {status}
      </div>
      <ul id={listId} className="ops-search__list" role="listbox" aria-label="Corredores encontrados" hidden={!showList || !hits.length}>
        {hits.map((r, i) => (
          <li
            key={r.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            className="ops-search__opt"
            onPointerEnter={() => setActive(i)}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => go(r)}
          >
            <div>
              <div className="ops-search__name">
                <Highlight name={r.n} query={term} />
              </div>
              <div className="ops-search__meta">
                #{r.b} · {r.c} · {r.r}
              </div>
            </div>
            <Icon name="arrow" />
          </li>
        ))}
      </ul>
      {showList && !hits.length ? (
        <div className="ops-search__list">
          <p className="ops-search__empty">
            {failed ? "No se pudo cargar el buscador. Inténtalo de nuevo." : !records ? "Cargando corredores…" : "Sin resultados. Prueba con tu número de dorsal."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
