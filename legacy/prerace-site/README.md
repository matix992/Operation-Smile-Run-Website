# Operation Smile Run

Website for the Operation Smile CCS charity run. Plain HTML, CSS and JavaScript with no build step.

## Preview locally

- **VS Code:** install the recommended *Live Server* extension, then right-click `index.html` → **Open with Live Server**.
- **Terminal:** `python3 -m http.server 8000`, then open http://localhost:8000

## Structure

```
index.html            Single page: hero, about, details, impact, register, FAQ, footer
css/
  base.css            Colors, fonts, reset. Change the :root variables to restyle everything
  layout.css          Container, header, sections, grid, footer, mobile breakpoints
  components.css      Buttons, hero, cards, stats, countdown, FAQ
js/
  main.js             Mobile menu, race-day countdown, footer year
assets/
  images/             Photos and the logo (hero.jpg and logo.jpg are used by the page)
  icons/              SVG icons / favicons
  docs/               PDFs: waivers, route maps, flyers
```

## To-do before launch

- [ ] Replace every `[placeholder]` in `index.html` (search for `[`)
- [ ] Set the race start in the countdown's `data-date` attribute
- [ ] Add the registration and donation links (search for `href="#"`)
- [ ] Compress photos (keep each under ~300 KB) before adding them to `assets/images/`

## Conventions

- File names: lowercase-with-dashes (`route-map.pdf`, `team-photo.jpg`)
- New styles go in the matching CSS file; reuse the `:root` variables instead of hard-coding colors
