import type { Metadata, Viewport } from "next";
import { Fira_Sans, Fira_Sans_Condensed } from "next/font/google";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/components.css";
import "@/styles/pages.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { EVENT, SITE } from "@/config/event";

// Latin covers every Spanish character (á é í ó ú ñ ü ¿ ¡). Three files total
// keep the first render fast on mobile connections.
const fira = Fira_Sans({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-fira",
  display: "swap",
});
const firaCondensed = Fira_Sans_Condensed({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-fira-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `Resultados — ${EVENT.name}`,
    template: `%s · ${EVENT.shortName} ${EVENT.edition}`,
  },
  description: `Resultados, premiación y certificados de la ${EVENT.name}, ${EVENT.city}, 29 de noviembre de 2026. A beneficio de la ${EVENT.beneficiary}.`,
  applicationName: `${EVENT.shortName} ${EVENT.edition}`,
  openGraph: {
    type: "website",
    locale: "es_BO",
    siteName: EVENT.name,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#1f2347",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-BO" className={`${fira.variable} ${firaCondensed.variable}`}>
      <body>
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
