/* OPS RUN 26' — React components (ESM). Requires React 18+ and the stylesheet ./ops-run.css plus ../tokens/tokens.css.
   import { Button, ResultsTable } from './design-system/components/ops-run.jsx'; */
import * as R from 'react';

  var h = R.createElement;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }

  /* 24px line icons, 2px stroke, currentColor */
  var PATHS = {
    search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.3-4.3'],
    chevron: ['M6 9l6 6 6-6'],
    arrow: ['M7 17L17 7', 'M8 7h9v9'],
    flag: ['M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z', 'M4 22v-7'],
    start: ['M5 12h14', 'M13 6l6 6-6 6'],
    download: ['M12 3v12', 'M7 10l5 5 5-5', 'M5 21h14'],
    share: ['M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7', 'M16 6l-4-4-4 4', 'M12 2v13'],
    close: ['M18 6L6 18', 'M6 6l12 12'],
    menu: ['M4 7h16', 'M4 12h16', 'M4 17h16']
  };
  function Icon(p) {
    return h('svg', { className: cx('ops-icon', p.className), viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
      (PATHS[p.name] || []).map(function (d, i) { return h('path', { key: i, d: d }); }));
  }

  function Button(p) {
    var variant = p.variant || 'primary';
    var cls = cx('ops-btn', 'ops-btn--' + variant, p.size === 'sm' && 'ops-btn--sm', p.className);
    var kids = [p.icon && h(Icon, { key: 'i', name: p.icon }), h('span', { key: 't' }, p.children)];
    if (p.href) return h('a', { className: cls, href: p.href }, kids);
    return h('button', { type: p.type || 'button', className: cls, disabled: p.disabled, onClick: p.onClick }, kids);
  }

  function DuoHeadline(p) {
    var Tag = p.as || 'h2';
    var size = p.size || 'lg';
    var serif = h('span', { key: 's', className: 'ops-duo__serif' }, p.serif);
    var display = h('span', { key: 'd', className: 'ops-duo__display' }, p.display);
    return h(Tag, { className: cx('ops-duo', 'ops-duo--' + size, p.order === 'display-first' && 'ops-duo--reverse', p.className) },
      p.order === 'display-first' ? [display, serif] : [serif, display]);
  }

  function Chip(p) {
    return h('span', { className: cx('ops-chip', 'ops-chip--' + (p.tone || 'neutral'), p.className) }, p.children);
  }

  function Bib(p) {
    var distance = p.distance || '5K';
    var white = p.variant === 'blanco';
    var style = p.tilt ? { transform: 'rotate(' + p.tilt + 'deg)' } : undefined;
    var holes = [{ left: 10, top: 10 }, { right: 10, top: 10 }, { left: 10, bottom: 34 }, { right: 10, bottom: 34 }];
    return h('div', { className: cx('ops-bib', white && 'ops-bib--blanco', p.float && 'ops-bib--float', p.className), style: style, role: 'img', 'aria-label': 'Dorsal ' + p.number + ', distancia ' + distance },
      holes.map(function (s, i) { return h('i', { key: 'h' + i, className: 'ops-bib__hole', style: s }); }),
      h('div', { className: 'ops-bib__top' },
        h('div', null,
          h('div', { className: 'ops-bib__event' }, p.event || 'Carrera Operación Sonrisa'),
          h('div', { className: 'ops-bib__meta' }, p.meta || '29 · Noviembre · 2026 · Cochabamba')),
        h('div', { className: 'ops-bib__sponsor' }, 'Auspiciador', h('br'), 'principal: ', p.sponsor || 'Tigo')),
      h('div', { className: 'ops-bib__body' },
        h('div', { className: 'ops-bib__num' }, p.number),
        h('div', { className: 'ops-bib__side' },
          h('div', { className: 'ops-bib__stamp' }, h('b', null, distance), h('span', null, 'DISTANCIA')),
          h('div', { className: 'ops-bib__speed' }, h('i', { style: { width: 56 } }), h('i', { style: { width: 40 } }), h('i', { style: { width: 24 } })))),
      h('div', { className: 'ops-bib__foot' },
        h('span', null, 'Organiza: PEP · Operación Sonrisa'),
        h('span', null, 'Auspicia: Macor')));
  }

  function SiteHeader(p) {
    var links = p.links || [{ label: 'Resultados', href: '#' }, { label: 'Premiación', href: '#' }, { label: 'La causa', href: '#' }, { label: 'Evento', href: '#' }];
    return h('header', { className: 'ops-header' },
      h('a', { className: 'ops-header__brand ops-focus', href: p.homeHref || '#' },
        p.logo ? h('img', { src: p.logo, alt: "OPS RUN 26'", height: 40 }) : h('span', { className: 'ops-header__mark' }, "OPS RUN 26'")),
      h('nav', { className: 'ops-header__nav', 'aria-label': 'Principal' },
        links.map(function (l) { return h('a', { key: l.label, href: l.href, 'aria-current': l.label === p.current ? 'page' : undefined, className: 'ops-focus' }, l.label); })),
      h('div', { className: 'ops-header__cta' }, h(Button, { size: 'sm', icon: 'search' }, 'Busca tu tiempo')),
      h('button', { className: 'ops-header__menu ops-focus', 'aria-label': 'Abrir menú' }, h(Icon, { name: 'menu' })));
  }

  function RaceCard(p) {
    return h('button', { type: 'button', className: cx('ops-race', p.active && 'ops-race--active'), 'aria-pressed': !!p.active, onClick: p.onClick },
      h('span', { className: 'ops-race__title' }, p.title),
      p.subtitle && h('span', { className: 'ops-label ops-muted' }, p.subtitle),
      h('span', { className: 'ops-race__line' }, h(Icon, { name: 'start' }), h('b', null, p.started), ' largaron'),
      h('span', { className: 'ops-race__line' }, h(Icon, { name: 'flag' }), h('b', null, p.finished), ' finalizaron'));
  }

  function highlight(text, q) {
    if (!q) return text;
    var i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return text;
    return [text.slice(0, i), h('mark', { key: 'm' }, text.slice(i, i + q.length)), text.slice(i + q.length)];
  }

  function SearchBox(p) {
    var st = R.useState(p.defaultValue || ''); var q = st[0], setQ = st[1];
    var ac = R.useState(0); var active = ac[0], setActive = ac[1];
    var list = p.athletes || [];
    var term = q.trim();
    var hits = term.length < 2 ? [] : list.filter(function (a) {
      return a.name.toLowerCase().indexOf(term.toLowerCase()) >= 0 || String(a.bib) === term.replace('#', '');
    }).slice(0, 6);
    var open = term.length >= 2 || p.forceOpen;
    var id = p.id || 'ops-search';
    function pick(a) { if (p.onSelect) p.onSelect(a); }
    function onKey(e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(active + 1, hits.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, 0)); }
      if (e.key === 'Enter' && hits[active]) pick(hits[active]);
      if (e.key === 'Escape') setQ('');
    }
    return h('div', { className: cx('ops-search', p.size === 'lg' && 'ops-search--lg', p.className) },
      h('label', { htmlFor: id + '-input', className: 'ops-label', style: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' } }, 'Buscar corredor'),
      h('div', { className: 'ops-search__field' },
        h(Icon, { name: 'search' }),
        h('input', { id: id + '-input', className: 'ops-search__input', type: 'search', value: q, placeholder: p.placeholder || 'Busca por nombre o número de dorsal', autoComplete: 'off', role: 'combobox', 'aria-expanded': open, 'aria-controls': id + '-list', onChange: function (e) { setQ(e.target.value); setActive(0); }, onKeyDown: onKey }),
        q && h('button', { type: 'button', className: 'ops-search__clear ops-focus', 'aria-label': 'Borrar búsqueda', onClick: function () { setQ(''); } }, h(Icon, { name: 'close' }))),
      open && h('ul', { id: id + '-list', className: 'ops-search__list', role: 'listbox' },
        hits.length ? hits.map(function (a, i) {
          return h('li', { key: a.bib, role: 'option', 'aria-selected': i === active, className: 'ops-search__opt', onMouseEnter: function () { setActive(i); }, onClick: function () { pick(a); } },
            h('div', null,
              h('div', { className: 'ops-search__name' }, highlight(a.name, term)),
              h('div', { className: 'ops-search__meta' }, '#' + a.bib + ' · ' + a.category + ' · ' + a.distance)),
            h(Icon, { name: 'arrow' }));
        }) : h('li', { className: 'ops-search__empty' }, 'Sin resultados. Prueba con tu número de dorsal.')));
  }

  function FilterSelect(p) {
    var id = p.id || ('ops-sel-' + String(p.label).toLowerCase().replace(/\W+/g, '-'));
    return h('div', { className: 'ops-select' },
      h('label', { htmlFor: id, className: 'ops-select__label' }, p.label),
      h('select', { id: id, className: 'ops-select__control', value: p.value, defaultValue: p.value === undefined ? p.defaultValue : undefined, onChange: p.onChange },
        (p.groups || [{ options: p.options || [] }]).map(function (g, gi) {
          var opts = g.options.map(function (o) { var v = typeof o === 'string' ? o : o.value; var l = typeof o === 'string' ? o : o.label; return h('option', { key: v, value: v }, l); });
          return g.label ? h('optgroup', { key: gi, label: g.label }, opts) : opts;
        })),
      h(Icon, { name: 'chevron' }));
  }

  function Place(p) {
    var n = p.place;
    return h('span', { className: cx('ops-place', n >= 1 && n <= 3 && 'ops-place--' + n) }, n == null ? '—' : n);
  }
  function statusChip(s) {
    if (s === 'DNF') return h(Chip, { tone: 'danger' }, 'No finalizó');
    if (s === 'DSQ') return h(Chip, { tone: 'danger' }, 'Descalificado');
    if (s === 'DNS') return h(Chip, { tone: 'outline' }, 'No largó');
    return null;
  }

  function ResultsTable(p) {
    var rows = p.rows || [];
    var gLabel = p.genderLabel || 'Damas / Varones';
    return h('table', { className: 'ops-table' },
      p.caption && h('caption', { className: 'ops-label ops-muted', style: { textAlign: 'left', paddingBottom: 8 } }, p.caption),
      h('thead', null, h('tr', null,
        h('th', { className: 'c', scope: 'col' }, 'Puesto'),
        h('th', { scope: 'col' }, 'Corredor'),
        h('th', { className: 'c', scope: 'col' }, gLabel),
        h('th', { className: 'c', scope: 'col' }, 'Categoría'),
        h('th', { className: 'r', scope: 'col' }, 'Ritmo'),
        h('th', { className: 'r', scope: 'col' }, 'Tiempo oficial'),
        h('th', { scope: 'col' }, h('span', { style: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' } }, 'Ver ficha')))),
      h('tbody', null, rows.map(function (r) {
        var status = r.status && r.status !== 'OK';
        return h('tr', { key: r.bib, className: r.bib === p.highlightBib ? 'is-me' : undefined },
          h('td', { className: 'c' }, h(Place, { place: status ? null : r.place })),
          h('td', null,
            h('div', { className: 'ops-runner__name' }, r.name),
            h('div', { className: 'ops-runner__meta' }, h('span', { className: 'ops-num' }, '#' + r.bib), h('span', null, '·'), h('span', null, r.gender + ' ' + r.age))),
          h('td', { className: 'c ops-num', style: { fontSize: 20, fontWeight: 700 } }, status ? '—' : r.genderPlace),
          h('td', { className: 'c' }, h('div', { className: 'ops-num', style: { fontSize: 20, fontWeight: 700 } }, status ? '—' : r.categoryPlace), h('div', { className: 'ops-pace' }, r.category)),
          h('td', { className: 'r' }, h('span', { className: 'ops-pace' }, status ? '—' : r.pace + ' /km')),
          h('td', { className: 'r' }, status ? statusChip(r.status) : h('span', { className: 'ops-time' }, r.time)),
          h('td', { className: 'c' }, h('a', { className: 'ops-row-link', href: r.href || '#', 'aria-label': 'Ver ficha de ' + r.name }, h(Icon, { name: 'arrow' }))));
      })));
  }

  function ResultRow(p) {
    var status = p.status && p.status !== 'OK';
    return h('a', { className: cx('ops-rrow', p.me && 'is-me'), href: p.href || '#' },
      h(Place, { place: status ? null : p.place }),
      h('div', null,
        h('div', { className: 'ops-runner__name' }, p.name),
        h('div', { className: 'ops-runner__meta' }, h('span', { className: 'ops-num' }, '#' + p.bib), h('span', null, '·'), h('span', null, p.category))),
      h('div', { className: 'ops-rrow__right' },
        status ? statusChip(p.status) : [h('div', { key: 't', className: 'ops-time' }, p.time), h('div', { key: 'p', className: 'ops-pace' }, p.pace + ' /km')]));
  }

  function TopFiveCard(p) {
    var rows = (p.rows || []).slice(0, 5);
    return h('section', { className: 'ops-top5', 'aria-label': 'Top 5 ' + p.distance },
      h('div', { className: 'ops-top5__head' },
        h('div', null, h('div', { className: 'ops-label' }, p.course || 'Recorrido completo'), h('div', { className: 'ops-top5__title' }, p.distance)),
        h('div', { className: 'ops-label' }, 'Tiempo oficial')),
      h('ol', { className: 'ops-top5__list' }, rows.map(function (r) {
        return h('li', { key: r.bib, className: 'ops-top5__item' },
          h(Place, { place: r.place }),
          h('div', null, h('div', { className: 'ops-runner__name' }, r.name), h('div', { className: 'ops-runner__meta' }, '#' + r.bib + ' · ' + r.gender + ' ' + r.age)),
          h('div', { style: { textAlign: 'right' } }, h('div', { className: 'ops-time', style: { fontSize: 22 } }, r.time), h('div', { className: 'ops-pace' }, r.pace + ' /km')));
      })),
      h('div', { className: 'ops-top5__foot' },
        h('span', { className: 'ops-muted', style: { fontSize: 14 } }, h('b', { className: 'ops-num', style: { color: 'var(--ink)', fontSize: 18 } }, p.finishers), ' finalizaron'),
        h(Button, { size: 'sm', href: p.href || '#' }, 'Ver resultados')));
  }

  function RankBox(p) {
    return h('div', { className: 'ops-rank' },
      h('span', { className: 'ops-label ops-muted' }, p.label),
      h('span', { className: 'ops-rank__value' }, h('b', null, p.place), h('span', { className: 'ops-muted' }, 'de ' + p.total)),
      p.href && h('a', { className: 'ops-link', href: p.href, style: { fontSize: 14, marginTop: 4 } }, p.linkLabel || 'Ver tabla'));
  }

  function SplitsTable(p) {
    var rows = p.rows || [];
    return h('table', { className: 'ops-table' },
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, 'Parcial'), h('th', { className: 'r', scope: 'col' }, 'Distancia'), h('th', { className: 'r', scope: 'col' }, 'Hora'),
        h('th', { className: 'r', scope: 'col' }, 'Ritmo'), h('th', { className: 'c', scope: 'col' }, 'Puesto'), h('th', { className: 'r', scope: 'col' }, 'Tiempo'))),
      h('tbody', null, rows.map(function (r) {
        var missing = !r.time;
        return h('tr', { key: r.name, className: r.finish ? 'is-me' : undefined },
          h('td', null, h('span', { className: 'ops-runner__name' }, r.name), missing && h('div', { className: 'ops-pace' }, 'Sin lectura')),
          h('td', { className: 'r ops-num', style: { fontSize: 18 } }, r.distance),
          h('td', { className: 'r ops-pace' }, missing ? '—' : r.clock),
          h('td', { className: 'r ops-pace' }, missing ? '—' : r.pace + ' /km'),
          h('td', { className: 'c ops-num', style: { fontSize: 18, fontWeight: 700 } }, missing ? '—' : r.place),
          h('td', { className: 'r' }, missing ? h('span', { className: 'ops-muted' }, '—') : h('span', { className: 'ops-time' }, r.time)));
      })));
  }

  function Laurel(p) {
    var leaves = [];
    for (var i = 0; i < 6; i++) {
      var deg = 255 - i * 22, a = deg * Math.PI / 180;
      var x = 48 + 34 * Math.cos(a), y = 46 - 34 * Math.sin(a);
      var rot = 180 - deg + 34;
      leaves.push(h('ellipse', { key: 'l' + i, cx: x, cy: y, rx: 4.5, ry: 11, transform: 'rotate(' + rot + ' ' + x + ' ' + y + ')' }));
      var x2 = 96 - x;
      leaves.push(h('ellipse', { key: 'r' + i, cx: x2, cy: y, rx: 4.5, ry: 11, transform: 'rotate(' + (-rot) + ' ' + x2 + ' ' + y + ')' }));
    }
    return h('div', { className: cx('ops-laurel', 'ops-laurel--' + p.place) },
      h('svg', { viewBox: '0 0 96 84', fill: 'currentColor', 'aria-hidden': 'true' }, leaves),
      h('b', null, p.place));
  }

  function PodiumCard(p) {
    return h('article', { className: 'ops-podium' },
      h(Laurel, { place: p.place }),
      h(Chip, { tone: 'brand' }, p.category),
      h('div', { className: 'ops-runner__name', style: { fontSize: 18, lineHeight: '22px', marginTop: 4 } }, p.name),
      h('div', { className: 'ops-runner__meta' }, '#' + p.bib + ' · ' + p.gender + ' ' + p.age),
      h('div', { className: 'ops-podium__stats' },
        h('div', { style: { textAlign: 'left' } }, h('div', { className: 'ops-label ops-muted' }, 'Tiempo'), h('div', { className: 'ops-time' }, p.time)),
        h('div', { style: { textAlign: 'right' } }, h('div', { className: 'ops-label ops-muted' }, 'Ritmo'), h('div', { className: 'ops-time' }, p.pace))));
  }

  function ImpactStat(p) {
    return h('div', { className: 'ops-impact' },
      h('span', { className: 'ops-impact__value' }, p.value),
      h('span', { className: 'ops-label' }, p.label),
      p.note && h('span', { className: 'ops-impact__note' }, p.note));
  }

  function Certificate(p) {
    return h('div', { className: cx('ops-cert', p.variant === 'amarillo' && 'ops-cert--amarillo'), role: 'img', 'aria-label': 'Certificado finisher de ' + p.name + ': ' + p.time + ' en ' + p.distance },
      h('div', { className: 'ops-cert__band', 'aria-hidden': 'true' }),
      h('div', null,
        h('span', { className: 'ops-cert__tag' }, p.event || 'Carrera Operación Sonrisa 2026'),
        h('div', { className: 'ops-cert__name' }, p.name),
        h('div', { className: 'ops-cert__line' }, (p.date || '29 de noviembre de 2026') + '  |  ' + p.distance + (p.category ? '  |  ' + p.category : ''))),
      h('div', { className: 'ops-cert__nums' },
        h('div', null, h('b', null, p.time), h('span', null, 'Tiempo oficial')),
        h('div', null, h('b', null, p.pace), h('span', null, 'Ritmo min/km')),
        p.place && h('div', null, h('b', null, p.place), h('span', null, 'Puesto general'))),
      h('div', { className: 'ops-cert__foot' },
        h('div', { className: 'ops-cert__quote' }, 'Para cada persona', h('br'), 'que cruce la meta.'),
        h('div', { className: 'ops-cert__sponsors' }, 'Organiza: PEP · Operación Sonrisa', h('br'), 'Auspicia: Tigo · Macor')));
  }

  function SponsorStrip(p) {
    var groups = p.groups || [];
    return h('div', { className: cx('ops-sponsors', p.lead && 'ops-sponsors--lead') },
      groups.map(function (g) {
        return h('div', { key: g.label, className: 'ops-sponsors__group' },
          h('span', { className: 'ops-label ops-muted' }, g.label),
          h('div', { className: 'ops-sponsors__logos' }, g.items.map(function (it) {
            var name = typeof it === 'string' ? it : it.name;
            return h('span', { key: name, className: 'ops-sponsors__slot', title: name }, it.logo ? h('img', { src: it.logo, alt: name }) : name);
          })));
      }));
  }


export { Icon, Button, DuoHeadline, Chip, Bib, SiteHeader, RaceCard, SearchBox, FilterSelect, ResultsTable, ResultRow, TopFiveCard, RankBox, SplitsTable, PodiumCard, ImpactStat, Certificate, SponsorStrip };
