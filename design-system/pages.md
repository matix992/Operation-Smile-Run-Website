# Page schema

The website's structure, page by page and section by section. Each block lists its **theme ground**, the **components** it uses and its **mobile behaviour**. Token names are in `code`.

## Site map

```
/                         Inicio (home)
/resultados               Resultados — ?distancia=5k&categoria=…&genero=…&parcial=…
/resultados/{bib}         Ficha del corredor (runner page) — share URL
/resultados/{bib}/certificado   Certificate (PNG / PDF download)
/premiacion               Premiación (podiums by category)
/la-causa                 ¿Por qué corremos? (Operación Sonrisa)
/evento                   Recorrido, horario, kit, categorías
/auspiciadores            Gracias a nuestros auspiciadores
/contacto                 Contacto y correcciones
```

**Global header** (`surface` with a hairline `line` bottom border, sticky). The smile logo or the event name sits on the left. The nav (Resultados · Premiación · La causa · Evento) sits on the right with a `SearchBox` (compact) and the primary `Button` "Busca tu tiempo". **Mobile:** logo, a search icon and a hamburger, which opens a full-screen `surface-sunken` menu with `display-sm` links.

**Global footer** (`surface-sunken`). The `SponsorStrip` has ORGANIZA (PEP Running, Operación Sonrisa), AUSPICIADOR PRINCIPAL (Tigo), AUSPICIA (Macor) and PUNTOS DE VENTA (Farmacorp, SuperTicket). Below it are social links, the timing-company credit, and privacy notes in `caption`.

---

## 1. Inicio — `/`

| # | Section | Ground | Content and components | Mobile |
|---|---|---|---|---|
| 1 | **Hero** | `surface` + duotone photo | `DuoHeadline` *Carrera* / **BENÉFICA** (or *Los* / **RESULTADOS** after race day), a date pill `29.11.26`, "Cochabamba · corre por una causa", the primary `Button` "Busca tu tiempo" and a secondary "Ver resultados". A large `Bib` floats on the right at −6°. | The bib moves below the text at 70% scale. The headline uses `display-md`. |
| 2 | **Search band** | `surface-band` | A large `SearchBox` (name or bib) across 8 columns, with "Escribe tu nombre o número de dorsal" helper text. | Full width, sticky under the header while scrolling the home page. |
| 3 | **Resultados por distancia** | `surface` | Two `TopFiveCard`s side by side (5K and 1.5K Niños). Each shows the top 5, finisher count and "Ver resultados →". | Stacked. |
| 4 | **Impact numbers** | `surface-band` | `DuoHeadline` *¡Gracias* / **POR CORRER!** and three `ImpactStat`s: corredores · Bs recaudados · sonrisas (surgeries funded). | 1 column, numbers at `num-lg`. |
| 5 | **Medalla finisher** | `crema` theme block | Medal photo + *Corre. Llega.* / **Llévatela.** + the "Descarga tu certificado" `Button`. | Image first. |
| 6 | **¿Por qué corremos?** | `surface` + duotone photo | A short cause text, the `[X]%` figure at `num-hero` in `accent`, and a "Conoce Operación Sonrisa" link. | Stacked. |
| 7 | **Sponsors** | `surface-sunken` | `SponsorStrip` (large). | Logos wrap two per row. |

**Before race day** (pre-event mode), sections 3–5 are replaced by: the countdown (*faltan* / **7** / **DÍAS**), Categorías, Kit oficial and El recorrido. This is the same structure as the Instagram sequence.

---

## 2. Resultados — `/resultados`

| # | Block | Content and components |
|---|---|---|
| 1 | **Page head** | `DuoHeadline` *Los* / **RESULTADOS**, then "Carrera Operación Sonrisa 2026 · 29.11.26 · Cochabamba" in `body-sm` `ink-muted`. |
| 2 | **Distance selector** | `RaceCard` × 2 (5K, 1.5K Niños): "{n} largaron · {n} finalizaron". The active card has a `brand-fill` border. |
| 3 | **Tabs** | Resultados · Premiación (pill tabs). |
| 4 | **Filters row** | `FilterSelect` Género (Todos / Damas / Varones), `FilterSelect` Categoría (Juvenil 11–19, Mayor 20–35, Master 35+; Niños hasta 10), `FilterSelect` Parcial, and `SearchBox`. Every filter writes to the URL. |
| 5 | **Table** | `ResultsTable` with these columns: Puesto · Corredor (name, `Chip` bib · category) · Damas/Varones · Categoría · Ritmo · Tiempo oficial · →. Status rows (No finalizó, Descalificado) sit at the end with a `danger` `Chip`. |
| 6 | **Pagination + export** | 50 per page, plus "Descargar CSV" (ghost `Button`). |

**Mobile:** the distance cards scroll horizontally, the filters collapse into a "Filtros (2)" button that opens a bottom sheet, and the table becomes a list of `ResultRow`s showing place, name, bib · category, time and pace.

---

## 3. Ficha del corredor — `/resultados/{bib}`

| # | Block | Content and components |
|---|---|---|
| 1 | **Back + search** | "← Resultados" and a compact `SearchBox`. |
| 2 | **Hero** | The runner name in `display-lg` (UPPERCASE italic) and *¡Lo lograste!* in `serif-lg` above it. A `Bib` with their number on the right. Award `Chip`s for podium places: "1° Damas", "1° Mayor". |
| 3 | **Finish card** | Tiempo oficial at `num-hero` in `accent`, then Tiempo chip, Ritmo and Distancia. A status `Chip` "Finalizó" and a "Cruzaste la meta a las 07:28" line. |
| 4 | **Ranking** | Three `RankBox`es: General "12 de 325", Damas "3 de 137", Categoría "1 de 48". Each links to the filtered table. |
| 5 | **Parciales** | `SplitsTable`: Parcial · Distancia · Hora · Tiempo · Ritmo · Puesto. Missed splits show "—" and the note "Sin lectura". |
| 6 | **Tu logro, para siempre** | Right after the ranking. Two cards on `surface-raised`: **Tu certificado** (A4 preview, "Certificado de podio · 1.° …" outline chip for winners, primary "Descargar certificado" = the screen's yellow element, secondary "Ver certificado") and **Comparte tu logro** (9:16 Story preview, secondary "Compartir historia" where the browser can share files, "Descargar historia", and otherwise the four manual steps with "Abrir Instagram"). Previews open in a modal dialog. Then "Comparte el enlace de tu resultado" (WhatsApp first, then Facebook, then copy link). Ineligible results show their reason instead. |
| 7 | **Corrección** | "¿Algo no está bien? Solicitar corrección" link, which opens the contact form pre-filled with the bib. |

**Mobile:** blocks stack in the same order, the bib shows at 50% next to the name, and the share buttons become a sticky bottom bar.

**Share preview (Open Graph):** a 1200×630 image: the bib with name, time, distance and the event mark.

---

## 4. Premiación — `/premiacion`

The page head is *La* / **PREMIACIÓN**. It has the distance `RaceCard`s, filter pills (Todos · Damas · Varones), then one block per category (General, Juvenil 11–19, Mayor 20–35, Master 35+, Niños hasta 10). Each block has a `display-sm` title, a counter (3/3) and three `PodiumCard`s. Awards follow the no-double-award rule: an overall winner is removed from their category podium, and this rule is explained under an "¿Cómo premiamos?" link.

**Mobile:** each category is an accordion and the podium cards scroll horizontally.

## 5. La causa — `/la-causa`

The page head is *¿Por qué* / **CORREMOS?** on a duotone photo. It contains the foundation story in `body-lg` (max 66ch), the `[X]%` figure, `ImpactStat`s, a quote from the foundation in `serif-md`, and the "Donar" / "Conoce más" buttons. Use the Crema theme for reading.

## 6. Evento — `/evento`

Its sections are: *el* / **RECORRIDO** (the dark route map with a yellow line and a legend of start, finish and hydration); **CATEGORÍAS** (a table: 5K Juvenil 11–19, Mayor 20–35, Master 35+; 1.5K Niños hasta 10); *Kit* / **OFICIAL** (polera oficial, dorsal con chip, medalla finisher, with an image of each); and the **schedule** (fecha 29 de noviembre, hora 07:00, partida PEP Running Box) with a map link.

## 7. Auspiciadores — `/auspiciadores`

This page uses the Crema theme. It has *Gracias a nuestros* / **AUSPICIADORES**, then the principal sponsor (Tigo) large on a `surface-band` panel with the line "por sumarse a la Carrera Operación Sonrisa y correr con nosotros por más sonrisas", followed by the tiered logos.

---

## States every page needs

- **Loading:** skeleton rows in `surface-raised` with a 1.2s shimmer (none when `prefers-reduced-motion`).
- **No results:** *Ups,* / **SIN RESULTADOS**, then "Revisa el nombre o prueba con tu número de dorsal."
- **Results not yet published:** a countdown or "Los resultados oficiales se publicarán el 29.11 a las 12:00."
- **Provisional results:** a yellow `brand-fill` banner reading "Resultados provisionales — pueden cambiar hasta el {fecha}."
