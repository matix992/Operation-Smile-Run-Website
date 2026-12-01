# RaceCard

The distance selector at the top of Resultados and Premiación. It shows the distance, then how many runners started ("largaron") and finished ("finalizaron").

- One card per distance (5K, 1.5K Niños). The active card gets a yellow border and a short yellow rule under the title.
- Behaves as a toggle button (`aria-pressed`). Keep the selection in the URL (`?distancia=5k`).
- On mobile, cards sit in a horizontal scroll row.
- If starters and finishers differ a lot, check the timing data before publishing.
