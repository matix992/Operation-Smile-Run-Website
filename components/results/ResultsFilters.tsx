"use client";

/**
 * Filters row: Género, Categoría, Parcial (FilterSelect) and a name/bib field.
 * Every change writes to the URL (shareable) and resets pagination. It is a
 * plain GET form, so it also works without JavaScript.
 * Under 760px the row collapses into a "Filtros (n)" button that opens the
 * same form as a bottom sheet.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FilterSelect, type Option } from "@/components/ops/ops";
import { Icon } from "@/components/ops/Icon";

export function ResultsFilters({
  raceSlug,
  values,
  genders,
  categories,
  splits,
}: {
  raceSlug: string;
  values: { genero: string; categoria: string; parcial: string; q: string };
  genders: Option[];
  categories: Option[];
  splits: Option[] | null;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const active = [values.genero, values.categoria, values.parcial, values.q].filter(Boolean).length;

  const apply = () => {
    const form = formRef.current;
    if (!form) return;
    const sp = new URLSearchParams();
    for (const [k, v] of new FormData(form).entries()) if (typeof v === "string" && v.trim()) sp.set(k, v.trim());
    start(() => router.push(`/resultados?${sp.toString()}`, { scroll: false }));
  };

  useEffect(() => {
    if (!open) return;
    formRef.current?.querySelector<HTMLElement>("select, input:not([type=hidden])")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("has-overlay");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("has-overlay");
    };
  }, [open]);

  function close() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  return (
    <div className="filters-wrap">
      <button ref={toggleRef} type="button" className="ops-btn ops-btn--secondary filters-toggle" aria-expanded={open} aria-controls="filtros" onClick={() => setOpen(true)}>
        <span>Filtros{active ? ` (${active})` : ""}</span>
      </button>
      {open ? <div className="filters-backdrop" onClick={close} aria-hidden="true" /> : null}
      <form
        id="filtros"
        ref={formRef}
        className={open ? "filters is-open" : "filters"}
        action="/resultados"
        method="get"
        role={open ? "dialog" : "search"}
        aria-modal={open ? true : undefined}
        aria-label="Filtrar resultados"
        aria-busy={pending}
        onSubmit={(e) => {
          e.preventDefault();
          apply();
          if (open) close();
        }}
      >
        <div className="filters__sheet-head">
          <span className="display-sm">Filtros</span>
          <button type="button" className="sheet__close-btn ops-focus" aria-label="Cerrar filtros" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <input type="hidden" name="distancia" value={raceSlug} />
        <FilterSelect id="f-genero" name="genero" label="Género" options={genders} defaultValue={values.genero} onChange={apply} />
        <FilterSelect id="f-categoria" name="categoria" label="Categoría" options={categories} defaultValue={values.categoria} onChange={apply} />
        {splits ? <FilterSelect id="f-parcial" name="parcial" label="Parcial" options={splits} defaultValue={values.parcial} onChange={apply} /> : null}
        <div className="ops-search filters__q">
          <label htmlFor="f-q" className="visually-hidden">
            Filtrar por nombre o dorsal
          </label>
          <div className="ops-search__field">
            <Icon name="search" />
            <input id="f-q" name="q" type="search" className="ops-search__input" defaultValue={values.q} placeholder="Nombre o dorsal" enterKeyHint="search" autoComplete="off" />
          </div>
        </div>
        <button type="submit" className="ops-btn ops-btn--secondary filters__submit">
          <span>Ver resultados</span>
        </button>
      </form>
    </div>
  );
}
