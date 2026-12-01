# Button

Pill-shaped actions in three weights: **primary** (yellow), **secondary** (outline) and **ghost** (underlined text).

- Use **one primary per screen**, for what the page is for: "Busca tu tiempo", "Descargar certificado".
- Labels are short verbs in Spanish, rendered in uppercase with 0.08em tracking. Never put white text on the yellow fill: the text is `on-brand`.
- Use secondary for the second choice ("Ver resultados", "Compartir") and ghost for low-weight actions inside cards ("Descargar CSV").
- Height is 48px (36px for `size="sm"`), so it is always tappable. Icons come from the 24px line set and sit before the label.
- The consumer provides `href` (renders an `<a>`) or `onClick` (renders a `<button>`).
