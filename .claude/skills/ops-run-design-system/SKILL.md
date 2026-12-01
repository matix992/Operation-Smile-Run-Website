---
name: ops-run-design-system
description: Use whenever building or changing any page, component, style or copy of the Carrera Operación Sonrisa 2026 (OPS RUN 26') results website — home, results table, runner page, awards, certificate, cause, event or sponsor pages. Applies the OPS RUN 26' design system (tokens, duo headlines, components, Spanish copy).
---

# OPS RUN 26' design system

All design decisions for this website come from `design-system/`. Follow it exactly; do not invent colours, fonts, spacing or components.

## Read first (in this order)

1. `design-system/README.md` — brand book: voice, colour rules, typography, grid, imagery, accessibility.
2. `design-system/pages.md` — the page schema: every page, section by section, with the component to use and mobile behaviour.
3. `design-system/instagram-to-web.md` — which Instagram post each section comes from (images in `design-system/reference/`).
4. The component's guideline in `design-system/components/docs/<Component>.md` before using it, and its props in `design-system/components/ops-run.d.ts`.

## How to use the files

- **Tokens:** import `design-system/tokens/tokens.css` once at the app entry. It defines every CSS variable (`--amarillo`, `--surface`, `--ink`, `--accent`, `--space-4`, `--radius-md`, `--font-display`…) and type classes (`.display-lg`, `.serif-lg`, `.num-md`, `.label`…). The dark theme **Noche** is the default; put `data-theme="crema"` on a wrapper for the light theme.
- **Tailwind (if the project uses it):** add `presets: [require('./design-system/tokens/tailwind.preset.js')]`. Utilities map to the same variables: `bg-surface`, `text-ink`, `text-accent`, `bg-brand-fill text-on-brand`, `rounded-pill`, `shadow-dorsal`, `font-display`.
- **React components:** `import { Button, DuoHeadline, ResultsTable, … } from './design-system/components/ops-run.jsx'` and import `design-system/components/ops-run.css` once. Copy a component into the project's own component folder if it needs changes, keeping its `ops-` class names and tokens.
- **Plain HTML / other frameworks:** reproduce the markup and `ops-` classes from `ops-run.jsx`; the CSS works without React.
- **Visual check:** open `design-system/gallery.html` in a browser to see every component in both themes.

## Hard rules

- Use **token variables only** — never hard-code hex values, font names or pixel spacing that a token covers. If a value is missing, add it to `tokens/tokens.json` **and** `tokens.css`, and say so.
- **Duo headline** for every page and section title: serif italic word + UPPERCASE italic display word (`DuoHeadline`). One per section.
- **Yellow (`--brand-fill`) is rationed:** one large yellow element per screen. Text on yellow is always `--on-brand`, never white.
- **Red (`--danger`) only for states** (No finalizó, Descalificado, errors).
- Times, places and bib numbers use tabular figures (`.num-*` classes or `font-variant-numeric: tabular-nums`).
- All UI copy in **Spanish**, informal *tú*, using the glossary in README §2 (Tiempo oficial, Tiempo chip, Ritmo, Puesto general, Damas/Varones, No finalizó…). Never ship placeholder brackets like `[000]` or `[X]%`.
- Accessibility: text ≥ 4.5:1 (all token pairs already pass), visible focus ring (`--focus-ring`), touch targets ≥ 44px, semantic tables, `prefers-reduced-motion` respected.
- Mobile first: 4-column grid, 16px margins; results table becomes `ResultRow` cards under 760px.
- Do **not** redraw the OPS RUN 26' smile logo or sponsor logos. Use the supplied files when they exist in `public/` or `assets/`; otherwise keep the text placeholders and tell the user.

## Open items (ask the user before finalising)

- Exact typefaces of the Instagram designer (current: Barlow Condensed, Instrument Serif, Inter from Google Fonts).
- Final logo SVG and sponsor logo files (Tigo, Macor, PEP, Operación Sonrisa, Farmacorp, SuperTicket).
- Derived colours to approve: `podio-bronce`, `ink-muted` (Noche), `danger-text` (Noche), `surface-highlight` (Noche).
- The real "[X]%" donated and the impact numbers.
