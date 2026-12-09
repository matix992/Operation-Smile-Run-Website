import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Instrument_Serif, Inter } from "next/font/google";
import "@/design-system/tokens/tokens.css";
import "@/design-system/components/ops-run.css";
import "@/styles/app.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LogoSprite } from "@/components/ops/LogoSprite";
import { EVENT, SITE } from "@/config/event";
import { color } from "@/lib/brand/tokens";

// Self-hosted at build time (the CSP blocks Google Fonts at runtime); display: swap.
// The variables feed --font-display / --font-serif / --font-sans in tokens.css.
const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-barlow-condensed",
  display: "swap",
});
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});
const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const description = `Resultados, premiación y certificados de la ${EVENT.campaignName}: 5K y 1.5K Niños en ${EVENT.city}, 29 de noviembre de 2026. Corremos por la ${EVENT.beneficiary}.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `Resultados · ${EVENT.campaignName}`,
    template: `%s · ${EVENT.mark}`,
  },
  description,
  applicationName: EVENT.mark,
  openGraph: {
    type: "website",
    locale: "es_BO",
    siteName: EVENT.campaignName,
    title: `Resultados · ${EVENT.campaignName}`,
    description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: color("oliva-profundo"),
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-BO" data-theme="noche" className={`${display.variable} ${serif.variable} ${sans.variable}`}>
      <body>
        <LogoSprite />
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        <SiteHeader mark={EVENT.mark} />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
