# From Instagram to web

Every web block has a parent post in the campaign. Use this table when building a section: open the post in *Referencias IG*, keep its headline pair and ground, and replace the post's fixed 4:5 frame with the web grid.

| Post (Instagram) | Headline pair | Ground | Becomes on the web | Component(s) |
|---|---|---|---|---|
| 01 · Lanzamiento | *Carrera* / **BENÉFICA** | Duotone photo | Home hero (pre-event) | `DuoHeadline`, `Button`, `Chip` date pill |
| 02 · Inscripciones | **INSCRIPCIONES** / *abiertas* | Duotone photo | Registration banner (pre-event) | `DuoHeadline`, `Button` |
| 03 · Fecha | *Fiesta* / **SOLIDARIA** / *única* | Duotone photo | Event info header: fecha · hora · partida | `DuoHeadline`, `label` style rows |
| Sistema | Palette + type | Oliva profundo | **This design system** | `tokens.json` |
| Dorsal | 026 · 5K | Amarillo | The `Bib` component — hero object on home and runner page | `Bib` |
| Categorías | *CATE* / **GORIAS** | Duotone photo | Categories table on /evento, category filter labels | `Chip`, `FilterSelect` |
| Kit oficial | *Kit* / **OFICIAL** | Duotone photo | Kit section on /evento | `DuoHeadline` |
| Tu dorsal | *Tu* / **DORSAL** | Duotone photo + floating bib | Runner page hero (bib with `shadow-dorsal`) | `Bib` |
| Medalla finisher | *Medalla* / **FINISHER** | Duotone photo | Home medal block; certificate | `Certificate` |
| El recorrido | *el* / **RECORRIDO** | Dark map | Route map on /evento | — (map) |
| ¿Por qué corremos? | *¿Por qué* / **CORREMOS?** | Duotone photo | /la-causa and home cause section | `ImpactStat` |
| Faltan 7 días | *faltan* / **7** / **DÍAS** | Duotone photo | Countdown (pre-event home) | `num-hero` |
| Los resultados | *Los* / **RESULTADOS** | Duotone photo + list | /resultados head; Damas / Varones grouping | `ResultsTable`, `ResultRow` |
| ¡Gracias por correr! | *¡Gracias* / **POR CORRER!** | Duotone photo | Home impact band | `ImpactStat` |
| Gracias a nuestros auspiciadores | *Gracias a nuestros* / **AUSPICIADORES** | Oliva profundo | /auspiciadores and footer | `SponsorStrip` |
| Gracias, Tigo (4 grounds) | *Gracias,* + logo | Noche, Amarillo, Crema | Sponsor thank-you panels; proves the Crema theme | `SponsorStrip` |
| Dorsal oficial (5K, 1.5K) | *Dorsal* / **OFICIAL** | Duotone photo | Bib variants: yellow = 5K, white = 1.5K Niños | `Bib` `distance` prop |
| Medalla — Así luce / Hecha para finishers | *Así luce tu* / **MEDALLA** | Crema / Negro | Medal block and certificate art | `Certificate` |

## Translation rules

1. **Square edges stay.** Posts have no rounded panels, so web sections are full-bleed bands. Radius is only for controls (`radius-sm`, `radius-pill`) and cards (`radius-md`).
2. **The footer strip on every post becomes the site footer.** Do not repeat it inside every section.
3. **A post is one idea, and so is a web section.** One duo headline per section; never two display lines fighting.
4. **Yellow is rationed** exactly as in the feed: one yellow hero object per screen.
5. **Placeholder brackets** in the posts (`[000]`, `[Nombre Apellido]`, `[X]%`) are live data on the web. Never ship the bracket.
