"use client";

/**
 * Global sticky header (design-system/pages.md, SiteHeader.md).
 * Desktop: event mark, nav, "Busca tu tiempo" (opens the search sheet).
 * Mobile (<760px): mark, search icon, menu button → full-screen surface-sunken menu.
 * The CTA is secondary so the page keeps its one yellow element.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ops/Icon";
import { SearchBox } from "@/components/ops/SearchBox";

export const NAV = [
  { href: "/resultados", label: "Resultados" },
  { href: "/premiacion", label: "Premiación" },
  { href: "/la-causa", label: "La causa" },
  { href: "/evento", label: "Evento" },
];

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function SiteHeader({ mark }: { mark: string }) {
  const pathname = usePathname() ?? "/";
  const [panel, setPanel] = useState<"none" | "menu" | "search">("none");
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => setPanel("none"), [pathname]);

  useEffect(() => {
    if (panel === "none") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanel("none");
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("has-overlay");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("has-overlay");
    };
  }, [panel]);

  const toggle = (p: "menu" | "search") => (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerRef.current = e.currentTarget;
    setPanel(panel === p ? "none" : p);
  };

  return (
    <>
      <header className="ops-header site-header">
        <div className="site-header__inner">
          {/* TODO(organizer): pass the official OPS RUN 26' smile logo (SVG in /public/brand) — never redraw it. */}
          <Link className="ops-header__brand ops-focus" href="/" aria-label={`${mark} — inicio`}>
            <span className="ops-header__mark">{mark}</span>
          </Link>
          <nav className="ops-header__nav" aria-label="Principal">
            {NAV.map((l) => (
              <Link key={l.href} href={l.href} className="ops-focus" aria-current={isCurrent(pathname, l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ops-header__cta">
            <button type="button" className="ops-btn ops-btn--secondary ops-btn--sm" aria-expanded={panel === "search"} aria-controls="search-sheet" onClick={toggle("search")}>
              <Icon name="search" />
              <span>Busca tu tiempo</span>
            </button>
          </div>
          <div className="site-header__mobile">
            <button type="button" className="ops-header__menu ops-focus" aria-label="Buscar corredor" aria-expanded={panel === "search"} aria-controls="search-sheet" onClick={toggle("search")}>
              <Icon name="search" />
            </button>
            <button type="button" className="ops-header__menu ops-focus" aria-label="Abrir menú" aria-expanded={panel === "menu"} aria-controls="menu-sheet" onClick={toggle("menu")}>
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <div id="search-sheet" className="sheet sheet--search" hidden={panel !== "search"} role="dialog" aria-modal="true" aria-label="Busca tu tiempo">
        <div className="l-container sheet__bar">
          <span className="ops-header__mark">{mark}</span>
          <button type="button" className="ops-header__menu sheet__close ops-focus" aria-label="Cerrar búsqueda" onClick={() => setPanel("none")}>
            <Icon name="close" />
          </button>
        </div>
        <div className="l-container sheet__body">
          <p className="ops-label ops-muted">Busca tu tiempo</p>
          {panel === "search" ? <SearchBox size="lg" autoFocus onNavigate={() => setPanel("none")} /> : null}
        </div>
      </div>

      <div id="menu-sheet" className="sheet" hidden={panel !== "menu"} role="dialog" aria-modal="true" aria-label="Menú">
        <div className="l-container sheet__bar">
          <span className="ops-header__mark">{mark}</span>
          <button type="button" className="ops-header__menu sheet__close ops-focus" aria-label="Cerrar menú" onClick={() => setPanel("none")} autoFocus>
            <Icon name="close" />
          </button>
        </div>
        <nav className="l-container sheet__body" aria-label="Principal (móvil)">
          <ul className="sheet__nav">
            <li>
              <Link href="/" className="display-sm ops-focus" aria-current={pathname === "/" ? "page" : undefined}>
                Inicio
              </Link>
            </li>
            {[...NAV, { href: "/auspiciadores", label: "Auspiciadores" }, { href: "/contacto", label: "Contacto" }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="display-sm ops-focus" aria-current={isCurrent(pathname, l.href) ? "page" : undefined}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
