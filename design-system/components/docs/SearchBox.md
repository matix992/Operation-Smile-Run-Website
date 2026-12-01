# SearchBox

Search for a runner by **name or bib number**, across all distances, with a type-ahead list.

- Starts suggesting at 2 characters and shows up to 6 matches. Each match shows the name (with the matched text underlined in yellow), then bib · category · distance.
- Keyboard: ↑/↓ to move, Enter to open, Esc to clear. Selecting a runner calls `onSelect`; the page navigates to `/resultados/{bib}`.
- The empty state tells the runner what to try next: "Sin resultados. Prueba con tu número de dorsal."
- `size="lg"` is the home page search band. The default size sits in the header and the filters row.
- The consumer provides the `athletes` index (name, bib, category, distance).
