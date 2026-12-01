# Carrera Operación Sonrisa 2026 — results website

This project is the results website for **Carrera Operación Sonrisa 2026 (OPS RUN 26')**, a charity 5K and 1.5K kids' run in Cochabamba on 29 November 2026. Part of the funds raised goes to Operación Sonrisa Bolivia.

## Design system (mandatory)

Every page, component, style and piece of copy must follow the design system in `design-system/`. The skill `.claude/skills/ops-run-design-system/SKILL.md` explains how. Read it before any UI work.

- Brand book: `design-system/README.md`
- Page schema (what goes on each page): `design-system/pages.md`
- Tokens: `design-system/tokens/tokens.css` (+ `tailwind.preset.js`, source `tokens.json`)
- Components: `design-system/components/ops-run.jsx` + `ops-run.css` (docs in `components/docs/`)
- Gallery: open `design-system/gallery.html`

## Key rules

- Dark "Noche" theme by default; "Crema" light theme via `data-theme="crema"`.
- Colours, fonts, spacing and radii come from tokens only; no hard-coded values.
- Titles use the duo headline (serif italic word + UPPERCASE italic word).
- One yellow hero element per screen; red only for error and DNF states.
- All UI text in Spanish (see the glossary in the README).
- Mobile first; accessible (WCAG AA contrast, focus rings, 44px targets).

## Site map

`/` Inicio · `/resultados` · `/resultados/{bib}` runner page · `/resultados/{bib}/certificado` · `/premiacion` · `/la-causa` · `/evento` · `/auspiciadores` · `/contacto`

Results features to build (see `pages.md`): search by name or bib with suggestions as you type across all distances; filters for distance, gender, category and split, kept in the URL; ranking boxes (overall, gender, category); splits; downloadable 1200×630 finisher certificate (also the share image); WhatsApp sharing; CSV export; awards podiums with the no-double-award rule; and a correction request form.

## This repo (implementation notes)

- **Stack:** Next.js 15 (App Router), React 19, TypeScript, plain CSS. No Tailwind, no UI library.
- **Styles:** `app/layout.tsx` imports `design-system/tokens/tokens.css`, `design-system/components/ops-run.css`, then `styles/app.css` (layout primitives and page composition; tokens only). Fonts are self-hosted with `next/font` (the CSP blocks Google Fonts).
- **Components:** typed ports of `ops-run.jsx` live in `components/ops/` (same `ops-` class names). Layout primitives (`Container`, `Section`, `Grid`) and the global header/footer live in `components/layout/`.
- **Data:** the site reads only `data/public/results.json` through `lib/data/results.ts`. It is produced by `npm run data:import` → `npm run data:publish` from the timing export (see README). `RESULTS_DATASET=sample` swaps in `data/sample/results.json` (fictitious runners, for UI work only; the site shows a "Datos de ejemplo" banner).
- **Runner URLs** are `/resultados/{entryId}` (stable across corrections); `/resultados/{bib}` redirects there.
- **Privacy:** Juvenil and Niños entries are published as first name + initials, without certificate, until `PRIVACY.minorsPublicationAuthorized` is confirmed in `config/event.ts`.
- **Checks:** `npm run check` (typecheck, lint, unit tests), `npm run build`, `npm run test:e2e`.
