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

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Always render <title>/<meta>/Open Graph in the initial HTML (never streamed),
  // so every crawler and link-preview bot sees them.
  htmlLimitedBots: /.*/,
  // Fonts for certificates / OG images are read from disk at runtime.
  outputFileTracingIncludes: {
    "/api/certificado/[entryId]": ["./assets/fonts/**/*", "./public/branding/**/*"],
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
