# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Carrera Operación Sonrisa 2026 — results website

This project is the results website for **Carrera Operación Sonrisa 2026 (OPS RUN 26')**, a charity 5K and 1.5K kids' run in Cochabamba on 29 November 2026. Part of the funds raised goes to Operación Sonrisa Bolivia. The README (in Spanish) is the full operator manual: data workflow, corrections, env vars, deployment and known limitations.

## Commands

Node ≥ 20.9. Set up with `npm install` and `cp .env.example .env.local`.

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server on :3000 |
| `RESULTS_DATASET=sample npm run dev` | Dev with the fictitious sample dataset (DNF/DSQ/DNS rows, splits, 1.5K) for UI work |
| `npm run check` | Typecheck + lint + Vitest (unit and integration). Run before committing. |
| `npx vitest run tests/unit/search.test.ts` | One test file (add `-t "name"` for one test) |
| `npm run build` | Production build. It also validates the dataset (see Data). |
| `npm run test:e2e` | Playwright against `next start` on :3100, using the installed Google Chrome (`channel: "chrome"`), desktop and mobile projects. **Run `npm run build` first.** |
| `npx playwright test -g "name" --project=escritorio` | One e2e test on one project (`escritorio` or `movil`) |
| `node scripts/qa.mjs http://localhost:3000 / /resultados …` | Visual QA at 375/768/1280/1440 px in both themes: overflow, console errors, single h1, OG tags, 44px targets, yellow usage. Screenshots go to `qa-shots/`. |
| `npm run data:import` / `data:publish -- --note "…"` / `data:rollback [file]` | Data pipeline (below) |
| `npm run data:sample` | Regenerate `data/sample/results.json` |
| `npm run data:audit-exports` | Audit certificate/Story exports over the published dataset; name-free report in `data/reports/export-audit.md`; exits 1 if a published finisher can't be exported |
| `npm run audit:results` | Independent reconciliation of the timing XLSX against the published dataset (stdlib Python reader, own ranks/pace/podiums); name-free CSVs in the git-ignored `audit/`; exits 1 on any app/source mismatch |
| `npm run audit:exports [-- --save]` | Requests every runner's real PDF, preview and Story from a running server (default :3100, run `npm run build && npx next start -p 3100` first) and validates them against `audit:results`; ineligible entries must get 403. Writes `audit/export_coverage.*` |

## Architecture

**Data flows one way. The site never reads raw spreadsheets.**

1. `data/sources.json` lists which timing XLSX (in the git-ignored `data/raw/`) and which sheets feed each distance.
2. `npm run data:import` (`scripts/import.ts` → `lib/ingest/pipeline.ts`) does several steps:
   - parses the XLSX (`lib/ingest/xlsx.ts`, `results-sheet.ts`, with header aliases);
   - applies `data/corrections.json`;
   - assigns stable IDs from `data/entry-ids.json`;
   - validates (`lib/validation/`);
   - ranks (`lib/ranking/engine.ts`) and computes awards (`lib/awards/engine.ts`);
   - builds the public dataset through `lib/privacy/publish.ts`.

   It writes the staged dataset and full reports to the git-ignored `data/private/`, plus a name-free report to `data/reports/`. It also prints a per-runner diff against the live dataset (`scripts/diff.ts`). Import is idempotent.
3. `npm run data:publish` promotes the staged file to `data/public/results.json`. It snapshots the previous version into `data/versions/` and appends the same diff to `CHANGELOG.md`, and it refuses to run while blocking errors remain.
4. `lib/data/results.ts` (`server-only`) imports that JSON, parses it with the zod `PublicDataset` schema at module load (so bad data fails the build), and exposes all queries. `lib/data/view.ts` maps entries to UI row shapes.

Key consequences:
- **Rankings, positions, pace and awards are computed only in the pipeline engines.** UI code reads the derived fields and never re-ranks. Pages, CSV/PDF export (`lib/export/`), certificates and OG images all read the same dataset.
- **Rules are configuration.** `config/event.ts` holds them: races, categories, divisions, `rankingBasis` (currently `official-order`, the spreadsheet's "Puesto" column, not time-sorted), podium size, `allowMultipleAwards: false` (no double award), provisional/official status flags, `PRIVACY`, `SPONSORS` and `CAUSE`. Rules are set per race in `RACES`: `resultsAvailable` hides a distance that has no file, and award grouping differs (5K: division and category; 1.5K: category only). Only flip status or privacy flags with written organizer confirmation. Config is applied at import time, so after changing a rule or privacy flag run `npm run data:import`, then `npm run data:publish -- --note "…"`, then re-audit with `audit:results` and `audit:exports`.
- **Privacy is enforced at publish time.** Restricted names never enter `data/public/` or the search index. Juvenil and Niños entries are published as first name + initials, with no club or custom OG image, until `PRIVACY.minorsPublicationAuthorized` is true. `minorsExportsWithInitials` is on (since 2026-12-09), so minors get a certificate and Story showing only that initials name (`fullName: null` in the export model). Never commit `data/raw/`, `data/private/` or `Results 5km/`.
- **Schemas:** `schemas/index.ts` (zod) defines `CanonicalEntry` (private, pipeline), `PublicEntry`/`PublicDataset` (site) and `Correction`. Change the schema first when adding a field.
- **Runner URLs** are `/resultados/{entryId}` (e.g. `5k-uw3s3d`), stable across corrections. `/resultados/{bib}` redirects there. If a source bib changes, add an alias in `data/entry-ids.json`.
- **Server routes:**
  - `app/api/certificado/[entryId]` (A4 PDF by default, `formato=png` preview) and `app/api/historia/[entryId]` (1080×1920 Story PNG) share `lib/exports/http.ts`: entry-ID validation, 403 with the ineligibility message, ETag, `?v={fingerprint}` = immutable, `X-Export-Entry`/`X-Export-Fingerprint` headers. `/resultados/[entryId]/certificado` and `/historia` re-export them. New export routes need fonts in `outputFileTracingIncludes` (`next.config.ts`).
  - `app/api/exportar` exports CSV or PDF.
  - `app/api/indice-busqueda` serves the static search index.
  - `app/api/contacto` handles correction requests: honeypot, signed token, in-memory rate limit, delivery set by `CONTACT_DELIVERY`. Requests never change results; organizers add entries to `data/corrections.json` by hand.
- **Certificate and Instagram Story** ("Tu logro, para siempre" on the runner page, `components/exports/ExportSection.tsx`). `EXAMPLES/` is the visual source of truth.
  - Data: `lib/exports/model.ts` (pure, zod `ParticipantExportData`, `resolveExport`) builds one validated snapshot per entry from the published dataset; `lib/exports/server.ts` `exportFor(e)` wires it to `lib/data/results.ts`. Podiums come from the published awards (no double award), never from category rank. The fingerprint covers every printed value plus the dataset version; cache keys never use names. Bump `EXPORT_TEMPLATE_VERSION` when the design changes.
  - Rendering lives in `lib/certificates/` (not `lib/exports/`). Layout: `certificate-a4.ts` and `story.ts` return absolute primitives (`prims.ts`), measured with fontkit; `render-pdf.ts` (pdf-lib, vector) and `render-satori.tsx` (next/og PNG) draw them. `bib.ts` is the shared bib (1–4 digits), `badge.ts` the 1°/2°/3° badge. `assets.ts` loads the bundled OFL fonts from `assets/fonts/`. Artwork colours are the `artwork` group in `tokens.json`.
  - `certificate.tsx` holds the renderers and an in-memory LRU of promises (concurrent requests share one render). `scene.ts` is only the 1200×630 bib card used as the runner's Open Graph image; `og.tsx` picks that card or the generic event card.
  - `lib/brand/artwork.ts` (PEP, Macor, Infinity, Operación Sonrisa logos, 5K route) is generated by `scripts/brand/trace_artwork.py` (potrace; dev-only Python deps); do not hand-edit. There is no 1.5K route: the Story uses a map-less panel, never the 5K route.
  - Instagram: the web cannot open the Story editor with an image (Meta's Sharing to Stories is native-app only), so the page uses Web Share with files when `canShare({files})`, else download + manual steps + a plain instagram.com link. Don't add `instagram-stories://` links.
  - Tests: `tests/unit/exports-model.test.ts`, `tests/integration/certificate.test.ts` (every eligible entry's layout in bounds), `tests/integration/exports-render.test.ts` (sample variants; `EXPORT_OUT=<dir>` dumps the files).
- **Logo:** vector paths in `lib/brand/logos.ts` (generated from the organizer's artwork; do not hand-edit), files in `public/brand/`. The root layout renders `<LogoSprite />` once; `<Logo />`/`<TigoMark />` are `<use>` references coloured by `--logo-mark`/`--logo-text`. Don't import `logos.ts` into client components.
- Security headers (CSP, which blocks Google Fonts) and redirects live in `next.config.ts`.
- Env vars (full table in the README): `NEXT_PUBLIC_SITE_URL` is required in production (canonical, OG, certificate verification link; it falls back to the Vercel production domain, otherwise to localhost). `CONTACT_FORM_SECRET` is also required in production, or the contact form stays disabled even with `CONTACT_DELIVERY` set. `CONTACT_DELIVERY=file` writes to `data/private/requests/` and does not work on Vercel.
- Path alias `@/*` points to the repo root. Tests stub `server-only` via `tests/fixtures/server-only-stub.ts`; `tests/fixtures/factory.ts` builds entries.
- `legacy/prerace-site/` is the old promo site, kept unchanged and excluded from TS.

## Design system (mandatory)

Every page, component, style and piece of copy must follow the design system in `design-system/`. The skill `.claude/skills/ops-run-design-system/SKILL.md` explains how. Read it before any UI work.

- Brand book: `design-system/README.md`
- Page schema (what goes on each page): `design-system/pages.md`
- Tokens: `design-system/tokens/tokens.css` (source `tokens.json`; `lib/brand/tokens.ts` reads them for certificates; `tailwind.preset.js` there is unused)
- Components: `design-system/components/ops-run.jsx` + `ops-run.css` (docs in `components/docs/`)
- Gallery: open `design-system/gallery.html`

Key rules:
- Dark "Noche" theme by default; "Crema" light theme via `data-theme="crema"`.
- Colours, fonts, spacing and radii come from tokens only; no hard-coded values.
- Titles use the duo headline (serif italic word + UPPERCASE italic word).
- One yellow hero element per screen; red only for error and DNF states.
- All UI text in Spanish (see the glossary in the README). Routes and query params are Spanish too (`distancia`, `genero`, `categoria`, `parcial`).
- Mobile first; accessible (WCAG AA contrast, focus rings, 44px targets).

Implementation:
- **Stack:** Next.js 15 (App Router), React 19, TypeScript (strict, `noUncheckedIndexedAccess`), plain CSS. No Tailwind, no UI library.
- **Styles:** `app/layout.tsx` imports `tokens.css`, then `ops-run.css`, then `styles/app.css` (layout primitives and page composition; tokens only). Fonts are self-hosted with `next/font`.
- **Components:** typed ports of `ops-run.jsx` live in `components/ops/` with the same `ops-` class names. Layout primitives (`Container`, `Section`, `Grid`) and the global header/footer live in `components/layout/`. Feature components live in `components/{results,awards,athletes,contact}/`.

## Site map

`/` Inicio · `/resultados` · `/resultados/{entryId}` runner page · `/resultados/{entryId}/certificado` · `/resultados/{entryId}/historia` · `/premiacion` · `/la-causa` · `/evento` · `/auspiciadores` · `/contacto` · `/privacidad`

Results features (see `pages.md`):
- search by name or bib, with suggestions as you type, across all distances;
- filters for distance, gender, category and split, kept in the URL;
- ranking boxes (overall, gender, category) and splits;
- "Tu logro, para siempre": A4 PDF certificate (participation or podium) and 1080×1920 Instagram Story, with previews and native sharing; the 1200×630 bib card is the share (OG) image;
- WhatsApp sharing and CSV export;
- awards podiums with the no-double-award rule;
- a correction request form.

Known gaps: no 1.5K results file yet, no split data in the source, contact form hidden until `CONTACT_DELIVERY` is set, and cause figures and sponsor logos are pending.
