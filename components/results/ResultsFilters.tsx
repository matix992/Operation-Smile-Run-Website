"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { Icon } from "@/components/ui/Icon";

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

/**
 * Filters are a plain GET form (works without JavaScript); with JavaScript,
 * selects apply immediately and the URL stays shareable. Changing any filter
 * resets pagination.
 */
export function ResultsFilters({
  raceSlug,
  values,
  divisions,
  categories,
  statuses,
  resetHref,
  hasActive,
}: {
  raceSlug: string;
  values: { genero: string; categoria: string; estado: string; q: string; orden: string; dir: string; por: string };
  divisions: FilterOption[];
  categories: FilterOption[];
  statuses: FilterOption[];
  resetHref: string;
  hasActive: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  const apply = () => {
    const form = formRef.current;
    if (!form) return;
    const sp = new URLSearchParams();
    for (const [k, v] of new FormData(form).entries()) if (typeof v === "string" && v.trim()) sp.set(k, v.trim());
    start(() => router.push(`/resultados?${sp.toString()}`, { scroll: false }));
  };

  const opt = (o: FilterOption) => (
    <option key={o.value} value={o.value}>
      {o.label}
      {o.count != null ? ` (${o.count})` : ""}
    </option>
  );

  return (
    <form
      ref={formRef}
      className="filters"
      action="/resultados"
      method="get"
      role="search"
      aria-label="Filtrar resultados"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <input type="hidden" name="distancia" value={raceSlug} />
      {values.orden ? <input type="hidden" name="orden" value={values.orden} /> : null}
      {values.dir ? <input type="hidden" name="dir" value={values.dir} /> : null}
      {values.por ? <input type="hidden" name="por" value={values.por} /> : null}
      <div className="field filters__search">
        <label className="field__label" htmlFor="f-q">
          Nombre o dorsal
        </label>
        <input id="f-q" name="q" className="input" type="search" defaultValue={values.q} placeholder="Ej.: María o 137" enterKeyHint="search" autoComplete="off" />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="f-genero">
          Género
        </label>
        <select id="f-genero" name="genero" className="select" defaultValue={values.genero} onChange={apply}>
          {divisions.map(opt)}
        </select>
      </div>
      <div className="field">
        <label className="field__label" htmlFor="f-categoria">
          Categoría
        </label>
        <select id="f-categoria" name="categoria" className="select" defaultValue={values.categoria} onChange={apply}>
          {categories.map(opt)}
        </select>
      </div>
      {statuses.length > 2 ? (
        <div className="field">
          <label className="field__label" htmlFor="f-estado">
            Estado
          </label>
          <select id="f-estado" name="estado" className="select" defaultValue={values.estado} onChange={apply}>
            {statuses.map(opt)}
          </select>
        </div>
      ) : null}
      <div className="filters__actions">
        <button type="submit" className="btn btn--primary">
          <Icon name="search" size="s" /> Buscar
        </button>
        {hasActive ? (
          <a href={resetHref} className="btn btn--secondary" onClick={(e) => { e.preventDefault(); start(() => router.push(resetHref, { scroll: false })); }}>
            Restablecer
          </a>
        ) : null}
      </div>
    </form>
  );
}
