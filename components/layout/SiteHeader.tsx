"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AthleteSearch } from "@/components/ui/AthleteSearch";
import { Icon } from "@/components/ui/Icon";

export const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/resultados", label: "Resultados" },
  { href: "/premiacion", label: "Premiación" },
  { href: "/evento", label: "Información del evento" },
  { href: "/contacto", label: "Contacto" },
];

function isCurrent(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [panel, setPanel] = useState<"none" | "menu" | "search">("none");

  useEffect(() => setPanel("none"), [pathname]);
  useEffect(() => {
    if (panel === "none") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel("none");
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panel]);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label="Inicio — Carrera Benéfica Operación Sonrisa CCS 2026">
          <Image src="/branding/operation-smile-ccs.png" alt="Operation Smile CCS" width={739} height={261} priority sizes="96px" />
        </Link>
        <nav className="nav" aria-label="Principal">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="nav__link" aria-current={isCurrent(pathname, n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="site-header__search">
          <AthleteSearch />
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label="Buscar atleta"
            aria-expanded={panel === "search"}
            aria-controls="panel-search"
            onClick={() => setPanel(panel === "search" ? "none" : "search")}
          >
            <Icon name={panel === "search" ? "x" : "search"} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Menú"
            aria-expanded={panel === "menu"}
            aria-controls="panel-menu"
            onClick={() => setPanel(panel === "menu" ? "none" : "menu")}
          >
            <Icon name={panel === "menu" ? "x" : "menu"} />
          </button>
        </div>
      </div>
      <div id="panel-search" className="mobile-panel" hidden={panel !== "search"}>
        <div className="container">{panel === "search" ? <AthleteSearch autoFocus onNavigate={() => setPanel("none")} /> : null}</div>
      </div>
      <div id="panel-menu" className="mobile-panel" hidden={panel !== "menu"}>
        <nav className="container" aria-label="Principal (móvil)">
          <ul className="mobile-nav">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} aria-current={isCurrent(pathname, n.href) ? "page" : undefined}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
