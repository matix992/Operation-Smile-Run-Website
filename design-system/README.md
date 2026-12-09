# OPS RUN 26'

The web design system for **Carrera Operación Sonrisa 2026**, a charity 5K and 1.5K run held in Cochabamba on 29 November 2026. A share of what is raised (the "[X]%" on the "¿Por qué corremos?" post) goes to Operación Sonrisa Bolivia's free cleft lip and palate surgeries for children. The system takes the visual language of the event's Instagram campaign (launch, registration, categories, kit, bib, medal, route, countdown, results and thank-you posts) and turns it into rules for the **results website**. The site has a home page, a results table, a page for each runner, awards, a finisher certificate, and the event and cause pages.

Start here, then read **Page schema** (`pages.md`) for the section-by-section layout of every page. Read **From Instagram to web** (`instagram-to-web.md`) to see which post each web block comes from.

---

## 1. Brand essence

**Run for a smile.** The site celebrates each finisher *and* the cause in the same breath. It should feel like the posts: warm, dark olive photos, sunshine yellow, big italic words, and one gentle serif line that makes it human.

| We are | We are not |
|---|---|
| Celebratory — every finisher is a hero | Elite or intimidating |
| Warm and solidary — the cause is always present | Sad or pitying about the children |
| Clear — a runner finds their time in seconds | Cluttered like a timing console |
| Local — Cochabamba, Spanish, bolivianos | Generic "global marathon" |

## 2. Voice and copy (Spanish, always)

The site is written in **Spanish**. Use the informal *tú*, short lines, and the vocabulary from the posts.

- **The duo headline** is the signature. Pair a warm serif word with a strong uppercase word: *Los* / **RESULTADOS** · *Tu* / **DORSAL** · *Medalla* / **FINISHER** · *el* / **RECORRIDO** · *¡Gracias* / **POR CORRER!** · *Kit* / **OFICIAL**.
- Speak to the runner: "Tu tiempo", "Tu medalla", "Descarga tu certificado".
- Celebrate first, then inform: "¡Lo lograste, Valentina! Cruzaste la meta en 28:14."
- Name the cause plainly and with dignity: "Corremos para apoyar a la Fundación Operación Sonrisa Bolivia y sus cirugías gratuitas para niños con labio y paladar fisurado."
- Use the signature lines from the posts: "Para cada persona que cruce la meta." · "Corre. Llega. Llévatela." · "Hecha para finishers."
- Numbers in Bolivian format: times as `mm:ss` or `h:mm:ss`, pace as `4:02 /km`, money as `Bs 12.500`, and dates as `29.11.26` in display or "29 de noviembre" in text.
- **Don't** use English UI words (Finished, Gun time, Overall). Use "Finalizó", "Tiempo oficial", "Tiempo chip", "General", "Damas", "Varones" and "Categoría".
- **Don't** use exclamation marks everywhere. Save them for the finish moment and the thank-you.

### Glossary for the results UI

| Concept | Copy |
|---|---|
| Overall place | Puesto general |
| Gender place | Puesto Damas / Varones |
| Category place | Puesto en categoría |
| Gun time | Tiempo oficial |
| Chip time | Tiempo chip |
| Pace | Ritmo (min/km) |
| Finished / DNF / DSQ / DNS | Finalizó / No finalizó / Descalificado / No largó |
| Splits | Parciales |
| Request correction | Solicitar corrección |
| Finisher certificate | Certificado finisher |

## 3. Colour

The palette is the event's **Sistema** sheet: Amarillo, Oliva, Oliva profundo, Gris, Blanco and Rojo Sonrisa. Crema, Arena and Negro are added from the posts' grounds. There are two themes:

- **Noche (primary).** Oliva profundo ground, crema text, yellow accents. This is the look of 80% of the posts. Use it for the home page, results and runner pages.
- **Crema (light).** The look of the "Gracias, Tigo" and medal posts. Use it for the certificate, sponsor and thank-you pages, and as a user preference for reading long tables in sunlight.

Rules (always use the token names):

- `brand-fill` (amarillo) takes **at most one large area per screen**: the bib, the primary button, or one hero block. Yellow is the sun, not wallpaper.
- Text on yellow is always `on-brand` (oliva profundo). **Never white on yellow.**
- The highlighted half of a duo headline uses `accent`. In Noche that is yellow. In Crema it is oliva profundo with a 6px `brand-fill` bar under the word, like the yellow rules in the posts.
- `danger` / `rojo-sonrisa` only ever means a state (No finalizó, Descalificado, form error), plus the heart in the logo. It is never decoration.
- Secondary text is `ink-muted`. Every text token is ≥4.5:1 on its ground in both themes (ratios are in each token's note).
- `surface-band` (oliva) marks the "cause" moments: Why we run, the impact numbers, sponsors.

## 4. Typography

There are three voices. The faces are free Google Fonts chosen to match the posts. **Confirm the exact faces used by the Instagram designer** and swap the families in `tokens.json` if they differ.

| Role | Family | Matches in the posts | Tokens |
|---|---|---|---|
| The strong word | Barlow Condensed 800–900 *italic*, UPPERCASE | BENÉFICA, INSCRIPCIONES, FINISHER, RESULTADOS | `display-xl` → `display-sm` |
| The warm word | Instrument Serif *italic* | *Carrera*, *abiertas*, *Gracias,* *Los*, *Tu* | `serif-xl` → `serif-sm` |
| Numbers | Barlow Condensed 700–800, tabular figures | 026, 29.11.26, [000] | `num-hero`, `num-lg`, `num-md` |
| Reading | Inter 400/500/700 | small print, labels | `body-lg` … `caption`, `label` |

- **Duo headline:** the serif line sits *above* and slightly left of the display line, and overlaps it by about 10% of the line height (`margin-bottom: -0.12em`). The serif is set in `ink` and the display in `accent`.
- Display text is **always italic and uppercase**. Serif text is always italic, in sentence case.
- Times, places and bibs **must** use tabular figures (`font-variant-numeric: tabular-nums`) so table columns align.
- Labels (`label`) are UPPERCASE with 0.1em tracking, as in "ORGANIZA:", "FECHA", "HORA" and "PARTIDA".
- Mobile scale: `display-xl` drops to `display-md` and `serif-xl` drops to `serif-lg`. Body never goes below 16px on mobile.

## 5. Layout and grid

- **Desktop:** a 12-column grid, max content width 1200px, 24px gutters (`space-6`), and 96px section padding (`space-24`).
- **Tablet:** 8 columns, 24px gutters.
- **Mobile:** 4 columns, 16px side margins (`space-4`), and 64px section padding (`space-16`).
- Sections are **full-bleed bands** with square edges (`radius-none`), like a feed of posts stacked vertically. Alternate `surface` → `surface-band` → `surface` so the page has rhythm.
- Left-aligned headlines on desktop, as in the posts. The only centred moments are the countdown and the certificate.
- Every section footer can carry the **sponsor strip** (ORGANIZA: PEP · Operación Sonrisa — AUSPICIA: Tigo · Macor). This is the same footer pattern used on every post.

## 6. Imagery

- **Runner photos get the olive duotone.** Set the photo to grayscale, then multiply an `oliva` layer at `photo-duotone-opacity` (0.72), then add 8% grain (`grain-opacity`). This is the treatment of the "Carrera BENÉFICA", "Fiesta SOLIDARIA" and "Gracias por correr" posts.
- Faces of children from Operación Sonrisa appear **only with written consent** from the foundation. Prefer runners, hands, medals and the finish arch.
- The **bib** and the **medal** are the two hero objects. Show them large, slightly rotated (−4° to −8°), and with `shadow-dorsal`.
- The route map (from the "el RECORRIDO" post) is a dark map with a yellow route line, a white start/finish marker and labelled streets.

## 7. Iconography and marks

- **Logo:** the *OPS RUN 26'* smile mark (a curved smile with the text "OPS RUN 26'" and two short strokes for eyes). The final logo was supplied in December 2026 and vectorised from the organizer's artwork: `public/brand/ops-run-26.svg` (amarillo mark, blanco lettering, for dark grounds) and `ops-run-26-negro.svg` (one colour). In the app it is drawn from `lib/brand/logos.ts` through the `Logo` component (`components/ops/Logo.tsx`), in brand colours on Noche and in one colour (`.ops-logo--mono`) on Crema and on the bib. It appears in the header, the footer, the bib, the certificate and the Open Graph images. Never redraw or recolour it beyond these two versions.
- **Icons:** 24px line icons with a 2px stroke, rounded caps, drawn in `currentColor`. The set is: search, chevron, arrow-up-right (to runner page), download, share, WhatsApp, flag (finish), runner, map-pin, clock and medal. Use one family (for example Lucide) and do not mix styles.
- **Laurel:** the yellow laurel with the place number marks podium places (1st–3rd), as in the medal and results posts.

## 8. Components (overview)

| Component | Use |
|---|---|
| `Button` | Primary (yellow pill), secondary (outline), ghost |
| `DuoHeadline` | The signature serif + display title |
| `Chip` | Distance / category / status chips (5K, 1.5K, Finalizó, No finalizó) |
| `Bib` | The race bib (dorsal): number, distance stamp, sponsors |
| `RaceCard` | Distance selector with started/finished counts |
| `SearchBox` | Name or bib search with a type-ahead list |
| `FilterSelect` | Category / gender / split dropdown |
| `ResultsTable` | The ranked results table (desktop) |
| `ResultRow` | The mobile results card row |
| `TopFiveCard` | Home preview card: top 5 per distance |
| `RankBox` | "1 de 361" ranking tile |
| `SplitsTable` | Splits on the runner page |
| `PodiumCard` | Podium winner card with laurel |
| `ImpactStat` | Cause numbers: runners, Bs raised, smiles |
| `Certificate` | Downloadable finisher certificate |
| `SponsorStrip` | ORGANIZA / AUSPICIA footer strip |

Each component's guidelines are in its card. The components ship in `components/bundle.js` as `window.OpsRun` and expect React 18. Their styles are in `components/bundle.css`, prefixed `ops-`.

## 9. Interaction and accessibility

- Focus: a 2px `focus-ring` outline with a 2px offset, on every interactive element. On Crema, add a 4px `oliva-profundo` halo under the ring so the yellow stays visible.
- Hover on table rows: `surface-highlight`. The runner's own row, when they arrive from search, stays highlighted.
- Motion: 150–200ms ease-out for hovers and menus. The only "show" animation is the finish card counting up the time once, and it respects `prefers-reduced-motion`.
- Touch targets are at least 44×44px. The mobile results row is fully tappable.
- Every colour pair was checked: text ≥4.5:1, and large display text, control borders and icons ≥3:1.

## 10. Assets in this system

- **Referencias IG:** crops of the Instagram templates that this system was built from (the Sistema sheet, the bib, the results post, the medal post, categories, "Gracias por correr", and the logo ideas board), plus the full overview. These are reference only; do not place them on the website.
