# ResultsTable

The ranked results table for desktop and tablet.

- Columns: Puesto · Corredor (name, bib, gender and age) · Damas/Varones place · Category place and name · Ritmo · Tiempo oficial · link to the runner page.
- Places 1–3 sit on gold, silver and bronze discs. All numbers use tabular figures.
- `highlightBib` marks the runner who arrived from search with a yellow left edge and `surface-highlight`.
- Status rows (DNF, DSQ, DNS) go at the end with "—" in place columns and a status chip in the time column.
- Paginate at 50 rows. Below 760px, render `ResultRow` instead.
