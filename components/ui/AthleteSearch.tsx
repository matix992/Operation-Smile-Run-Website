"use client";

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

/** Underlines the parts of the name that match the query words. */
function Highlight({ name, query }: { name: string; query: string }) {
  const tokens = parseQuery(query).tokens;
  if (!tokens.length) return <>{name}</>;
  const words = name.split(/(\s+)/);
  return (
    <>
      {words.map((w, i) => {
        const k = searchKey(w);
        const t = tokens.find((t) => k.startsWith(t));
        if (!t || !k) return <span key={i}>{w}</span>;
        // Folded and original strings have equal length for Latin names.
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

export function AthleteSearch({
  variant = "default",
  label = "Buscar atleta",
  placeholder = "Nombre o número de dorsal",
  autoFocus = false,
  onNavigate,
}: {
  variant?: "default" | "hero";
  label?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [records, setRecords] = useState<SearchRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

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

  const results = useMemo(() => (records && query.trim() ? searchRecords(records, query, 8) : []), [records, query]);
  const hasQuery = query.trim().length > 0;
  const showPopup = open && hasQuery;

  useEffect(() => setActive(results.length ? 0 : -1), [results]);

  useEffect(() => {
    const onDoc = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, []);

  const go = (r: SearchRecord) => {
    setOpen(false);
    setQuery("");
    onNavigate?.();
    router.push(`/resultados/${r.id}`);
  };

  const goAll = () => {
    setOpen(false);
    onNavigate?.();
    router.push(`/resultados?q=${encodeURIComponent(query.trim())}`);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      if (results.length) setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length) setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = results[active] ?? results[0];
      if (r) go(r);
      else if (hasQuery) goAll();
    } else if (e.key === "Escape") {
      if (open && hasQuery) {
        e.preventDefault();
        setOpen(false);
      } else {
        setQuery("");
      }
    }
  };

  const status = !hasQuery
    ? ""
    : failed
      ? "No se pudo cargar el buscador. Revisa tu conexión e inténtalo de nuevo."
      : !records
        ? "Cargando atletas…"
        : results.length
          ? `${results.length} ${results.length === 1 ? "resultado" : "resultados"}. Usa las flechas para elegir y Enter para abrir.`
          : "No encontramos atletas que coincidan con tu búsqueda.";

  return (
    <div ref={rootRef} className={`search${variant === "hero" ? " search--hero" : ""}`}>
      <label htmlFor={`${id}-input`} className="visually-hidden">
        {label}
      </label>
      <div className="search__field">
        <Icon name="search" className="search__icon" />
        <input
          ref={inputRef}
          id={`${id}-input`}
          className="search__input"
          type="search"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={placeholder}
          role="combobox"
          aria-expanded={showPopup}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPopup && active >= 0 ? `${listId}-${active}` : undefined}
          value={query}
          onFocus={() => {
            ensureIndex();
            setOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            ensureIndex();
          }}
          onKeyDown={onKeyDown}
        />
        {query ? (
          <button
            type="button"
            className="search__clear"
            aria-label="Borrar búsqueda"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
          >
            <Icon name="x" size="s" />
          </button>
        ) : null}
      </div>
      <div className="visually-hidden" role="status" aria-live="polite">
        {status}
      </div>
      <div className="search__popup" hidden={!showPopup}>
        <ul id={listId} role="listbox" aria-label="Atletas encontrados" className="search__list" hidden={!results.length}>
          {results.map((r, i) => (
            <li
              key={r.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className="search__option"
              onPointerEnter={() => setActive(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => go(r)}
            >
              <span className="search__name">
                <Highlight name={r.n} query={query} />
              </span>
              <span className="search__meta tnum">
                Dorsal {r.b} · {r.r} · {r.c}
              </span>
              {r.t ? <span className="search__time">{r.t}</span> : null}
            </li>
          ))}
        </ul>
        {hasQuery && records && !results.length ? (
          <p className="search__empty">
            No encontramos atletas que coincidan con tu búsqueda. Intenta con otro nombre o número de dorsal.
          </p>
        ) : null}
        {hasQuery && !records && !failed ? <p className="search__status">Cargando atletas…</p> : null}
        {failed ? <p className="search__status">No se pudo cargar el buscador. Inténtalo de nuevo.</p> : null}
        {results.length ? (
          <div className="search__footer">
            <button type="button" className="link-arrow" style={{ background: "none", border: 0, padding: 0 }} onClick={goAll}>
              Ver todos los resultados para “{query.trim()}” <Icon name="arrowRight" size="s" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
