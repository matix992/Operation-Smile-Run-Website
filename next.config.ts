import path from "node:path";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL && !process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  console.warn("⚠ NEXT_PUBLIC_SITE_URL no está definida: las URL canónicas, Open Graph y el sitemap apuntarán a http://localhost:3000.");
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // This folder is the app root (a lockfile higher up, e.g. in the home folder, must not change file tracing).
  outputFileTracingRoot: path.resolve(__dirname),
  // Always render <title>/<meta>/Open Graph in the initial HTML (never streamed),
  // so every crawler and link-preview bot sees them.
  htmlLimitedBots: /.*/,
  // Fonts for certificates / OG images are read from disk at runtime.
  outputFileTracingIncludes: {
    "/api/certificado/[entryId]": ["./assets/fonts/**/*", "./public/branding/**/*"],
    "/resultados/[entryId]/certificado": ["./assets/fonts/**/*", "./public/branding/**/*"],
    "/api/historia/[entryId]": ["./assets/fonts/**/*", "./public/branding/**/*"],
    "/resultados/[entryId]/historia": ["./assets/fonts/**/*", "./public/branding/**/*"],
    "/resultados/[entryId]/opengraph-image": ["./assets/fonts/**/*", "./public/branding/**/*"],
    "/opengraph-image": ["./assets/fonts/**/*", "./public/branding/**/*"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/branding/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/results", destination: "/resultados", permanent: true },
      { source: "/premios", destination: "/premiacion", permanent: true },
      { source: "/awards", destination: "/premiacion", permanent: true },
    ];
  },
};

export default nextConfig;
