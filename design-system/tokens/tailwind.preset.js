// OPS RUN 26' — Tailwind preset. Values point at the CSS variables in tokens.css, so themes switch automatically.
// Usage (tailwind.config.js):  presets: [require('./design-system/tokens/tailwind.preset.js')]
// and import './design-system/tokens/tokens.css' once in your app entry.
module.exports = {
  theme: {
    extend: {
      colors: {
        "amarillo": "var(--amarillo)",
        "amarillo-suave": "var(--amarillo-suave)",
        "oliva": "var(--oliva)",
        "oliva-profundo": "var(--oliva-profundo)",
        "gris": "var(--gris)",
        "blanco": "var(--blanco)",
        "crema": "var(--crema)",
        "arena": "var(--arena)",
        "negro": "var(--negro)",
        "rojo-sonrisa": "var(--rojo-sonrisa)",
        "surface": "var(--surface)",
        "surface-raised": "var(--surface-raised)",
        "surface-sunken": "var(--surface-sunken)",
        "surface-band": "var(--surface-band)",
        "surface-highlight": "var(--surface-highlight)",
        "ink": "var(--ink)",
        "ink-muted": "var(--ink-muted)",
        "ink-on-band": "var(--ink-on-band)",
        "accent": "var(--accent)",
        "brand-fill": "var(--brand-fill)",
        "on-brand": "var(--on-brand)",
        "line": "var(--line)",
        "line-strong": "var(--line-strong)",
        "danger": "var(--danger)",
        "danger-text": "var(--danger-text)",
        "focus-ring": "var(--focus-ring)",
        "podio-oro": "var(--podio-oro)",
        "podio-plata": "var(--podio-plata)",
        "podio-bronce": "var(--podio-bronce)"
      },
      fontFamily: {
        display: ['"Barlow Condensed"', '"Arial Narrow"', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      spacing: { '1': 'var(--space-1)', '2': 'var(--space-2)', '3': 'var(--space-3)', '4': 'var(--space-4)', '6': 'var(--space-6)', '8': 'var(--space-8)', '12': 'var(--space-12)', '16': 'var(--space-16)', '24': 'var(--space-24)' },
      borderRadius: { none: 'var(--radius-none)', sm: 'var(--radius-sm)', md: 'var(--radius-md)', pill: 'var(--radius-pill)' },
      boxShadow: { dorsal: 'var(--shadow-dorsal)' },
      maxWidth: { content: '1200px' },
    },
  },
};
