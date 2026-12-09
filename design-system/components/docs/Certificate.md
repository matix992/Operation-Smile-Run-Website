# Certificate and Instagram Story

Two personalised exports per finisher, generated on the server from the published results. Their designs are the references in `EXAMPLES/` (the visual source of truth); they keep their own look and do not follow the site's theme.

## Certificate (A4 landscape)

- Vector PDF, 297 × 210 mm, one page, real text with subset fonts, ready to print. PNG preview at 1685 × 1191 from the same layout.
- White page with yellow strips top and bottom and a thin border; the OPS RUN 26' logo and the event line at the top.
- Title in Instrument Serif Italic: **Certificado de participación**, or **Certificado de podio** for winners.
- "Se otorga el presente a", the name in Barlow Condensed Black Italic (shrinks, then breaks into two balanced lines; never truncated), a short yellow rule, and the sentence with distance, bib and category in bold.
- The runner's **bib** (see `Bib.md`) tilted on the right; for winners the **podium badge** over its lower-left corner: 1° gold `#FFDA55`, 2° silver `#C5CBD1`, 3° bronze `#CD8A58` (`artwork` tokens `podio-*`). "PODIO GENERAL" with the gender, or "PODIO CATEGORÍA" with the category.
- Four columns: Tiempo oficial (with "Llegada hh:mm"), Ritmo (min/km), Puesto general (de N), Puesto Damas/Varones (de N · categoría n de N).
- The bib number as an outlined watermark; organizers bottom left (ORGANIZA), sponsors bottom right (AUSPICIA); "RESULTADO PROVISIONAL" in the middle while results are provisional.

## Instagram Story (1080 × 1920)

- Opaque PNG on the Noche background. Logo and *Sonrisas* **INFINITAS** at the top.
- Route panel: the distance's own route (5K traced from the official route post). The 1.5K has no official route yet, so its panel shows the grid, the start/finish mark and the distance instead, never the 5K route.
- Bib over the panel, podium badge for winners, *¡Lo logré!*, the name, "Dorsal · Categoría", the official time in yellow, pace, distance ("5,0 km"), and general / gender / category places.
- Hashtags and sponsors at the bottom; "RESULTADO PROVISIONAL" while results are provisional.

## Rules

- Issued only to identified, public finishers with a complete result. Podiums come from the published awards (no double award).
- One layout per format (`lib/certificates/certificate-a4.ts`, `story.ts`) drawn by both renderers, so previews and downloads match.
- File names carry only the bib: `Certificado_OPSRUN26_Dorsal-132.pdf`, `Certificado_Podio_1_OPSRUN26_Dorsal-275.pdf`, `Historia_OPSRUN26_Dorsal-132.png`, `Historia_Podio_1_OPSRUN26_Dorsal-275.png`.
- The 1200 × 630 share image (Open Graph) is a separate bib card (`lib/certificates/scene.ts`).
