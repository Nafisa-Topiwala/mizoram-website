/* =========================================================
   Stage 2 — Interactive 3D terrain map (MapLibre GL JS)
   ========================================================= */
(() => {
  'use strict';
  const CFG = window.MIZO_MAP_CONFIG;
  const { CATEGORIES, DESTINATIONS, STATIONS, AIRPORTS, ROUTES } = window.MIZO_MAP;

  const $ = (s, r = document) => r.querySelector(s);
  const frame = $('#mapFrame');
  const canvas = $('#mapCanvas');
  const loading = $('#mapLoading');
  const card = $('#infoCard');
  const cardBody = $('#infoBody');
  const searchInput = $('#mapSearch');
  const results = $('#mapResults');
  const filtersEl = $('#mapFilters');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isNarrow = () => window.innerWidth < 760;

  const MIZORAM_BOUNDS = [[92.26, 21.94], [93.44, 24.52]];
  const HOME = { pitch: 52, bearing: -14 };
  const FONT = ['Noto Sans Regular'];
  const FONT_B = ['Noto Sans Bold'];
  const FONT_I = ['Noto Sans Italic'];
  const C = { red: '#bf202a', ink: '#221e1d', cream: '#e6ddd1', yellow: '#f9db02', cyprus: '#004e4e', blue: '#2b2e7e' };

  let map = null;
  let activeCat = 'all';
  let activeRoute = null;
  let activeDest = null;
  const markers = new Map();   // id -> { marker, el, dest }
  const vehicles = [];

  /* ---------------- Geometry helpers ---------------- */
  const toRad = (d) => (d * Math.PI) / 180;
  function km(a, b) {
    const R = 6371, dLat = toRad(b[1] - a[1]), dLon = toRad(b[0] - a[0]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function arc(a, b, bulge = 0.16, n = 72) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const cx = mx - dy * bulge, cy = my + dx * bulge;   // control point, offset to the left
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]);
    }
    return pts;
  }
  function measure(line) {
    const cum = [0];
    for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + km(line[i - 1], line[i]));
    return { line, cum, total: cum[cum.length - 1] };
  }
  function along(m, t) {
    const d = t * m.total;
    let i = 1;
    while (i < m.cum.length - 1 && m.cum[i] < d) i++;
    const seg = m.cum[i] - m.cum[i - 1] || 1, f = (d - m.cum[i - 1]) / seg;
    const a = m.line[i - 1], b = m.line[i];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  const line = (coords, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: coords } });
  const point = (ll, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: ll } });
  const fc = (features) => ({ type: 'FeatureCollection', features });

  /* ---------------- Brand map style ---------------- */
  function buildStyle() {
    const name = ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
    const terrainSrc = CFG.MAPTILER_KEY
      ? { type: 'raster-dem', url: `https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=${CFG.MAPTILER_KEY}`, tileSize: 256 }
      : { type: 'raster-dem', tiles: [CFG.terrainTiles], encoding: CFG.terrainEncoding, tileSize: 256, maxzoom: 14 };
    return {
      version: 8,
      glyphs: CFG.glyphs,
      sources: {
        omt: { type: 'vector', url: CFG.vectorTiles, attribution: CFG.attribution },
        dem: terrainSrc,
        hs: { ...terrainSrc },
      },
      sky: {
        'sky-color': '#cfd9d2', 'horizon-color': '#efe8dc', 'fog-color': '#e6ddd1',
        'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.25, 'atmosphere-blend': 0.6,
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#e8e0d0' } },
        { id: 'landcover-farm', type: 'fill', source: 'omt', 'source-layer': 'landcover',
          filter: ['in', ['get', 'class'], ['literal', ['farmland', 'grass']]],
          paint: { 'fill-color': '#d9d8b8', 'fill-opacity': 0.7 } },
        { id: 'landcover-wood', type: 'fill', source: 'omt', 'source-layer': 'landcover',
          filter: ['==', ['get', 'class'], 'wood'],
          paint: { 'fill-color': '#93ad7f', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.55, 12, 0.8] } },
        { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park',
          paint: { 'fill-color': '#7f9f6c', 'fill-opacity': 0.25 } },
        { id: 'landuse-town', type: 'fill', source: 'omt', 'source-layer': 'landuse',
          filter: ['in', ['get', 'class'], ['literal', ['residential', 'suburb', 'neighbourhood', 'commercial']]],
          paint: { 'fill-color': '#d8c9b6', 'fill-opacity': 0.8 } },
        { id: 'hillshade', type: 'hillshade', source: 'hs',
          paint: { 'hillshade-shadow-color': '#1f2a1e', 'hillshade-highlight-color': '#fff8ea',
                   'hillshade-accent-color': '#3b4a35', 'hillshade-exaggeration': 0.6, 'hillshade-illumination-direction': 315 } },
        { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water',
          paint: { 'fill-color': '#7fb0ab' } },
        { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway',
          filter: ['in', ['get', 'class'], ['literal', ['river', 'stream', 'canal']]],
          paint: { 'line-color': '#5f9c97',
                   'line-width': ['interpolate', ['linear'], ['zoom'], 6, ['match', ['get', 'class'], 'river', 0.8, 0.2], 12, ['match', ['get', 'class'], 'river', 3, 1]] } },
        { id: 'boundary-country', type: 'line', source: 'omt', 'source-layer': 'boundary',
          filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
          paint: { 'line-color': C.ink, 'line-width': 1.6, 'line-opacity': 0.75 } },
        { id: 'boundary-state', type: 'line', source: 'omt', 'source-layer': 'boundary',
          filter: ['==', ['get', 'admin_level'], 4],
          paint: { 'line-color': C.ink, 'line-width': 1, 'line-dasharray': [3, 2], 'line-opacity': 0.55 } },
        { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10,
          filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]],
          paint: { 'line-color': '#8f8378', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.4, 15, 2], 'line-opacity': 0.8 } },
        { id: 'road-secondary', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 8,
          filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]],
          paint: { 'line-color': '#6e625b', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 14, 3] } },
        { id: 'road-main', type: 'line', source: 'omt', 'source-layer': 'transportation',
          filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
          paint: { 'line-color': '#a23a33', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.7, 14, 4] } },
        { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation',
          filter: ['==', ['get', 'class'], 'rail'],
          paint: { 'line-color': C.ink, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 14, 2.5], 'line-dasharray': [4, 2] } },
        { id: 'peaks', type: 'symbol', source: 'omt', 'source-layer': 'mountain_peak', minzoom: 8.5,
          filter: ['has', 'name'],
          layout: { 'text-field': ['format', '▲ ', {}, name, {}, ['case', ['has', 'ele'], ['concat', '\n', ['to-string', ['get', 'ele']], ' m'], ''], { 'font-scale': 0.82 }],
                    'text-font': FONT_I, 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.2] },
          paint: { 'text-color': '#3a332f', 'text-halo-color': 'rgba(240,233,222,.9)', 'text-halo-width': 1.4 } },
        { id: 'water-name', type: 'symbol', source: 'omt', 'source-layer': 'water_name', minzoom: 9,
          layout: { 'text-field': name, 'text-font': FONT_I, 'text-size': 11 },
          paint: { 'text-color': '#1f5c58', 'text-halo-color': 'rgba(240,233,222,.85)', 'text-halo-width': 1.2 } },
        { id: 'waterway-name', type: 'symbol', source: 'omt', 'source-layer': 'waterway', minzoom: 9,
          filter: ['==', ['get', 'class'], 'river'],
          layout: { 'text-field': name, 'text-font': FONT_I, 'text-size': 11, 'symbol-placement': 'line', 'symbol-spacing': 400 },
          paint: { 'text-color': '#1f5c58', 'text-halo-color': 'rgba(240,233,222,.85)', 'text-halo-width': 1.2 } },
        { id: 'place-village', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 10,
          filter: ['in', ['get', 'class'], ['literal', ['village', 'hamlet', 'suburb']]],
          layout: { 'text-field': name, 'text-font': FONT, 'text-size': 11 },
          paint: { 'text-color': '#3a332f', 'text-halo-color': 'rgba(240,233,222,.9)', 'text-halo-width': 1.2 } },
        { id: 'place-town', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 6,
          filter: ['in', ['get', 'class'], ['literal', ['city', 'town']]],
          layout: { 'text-field': name, 'text-font': FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 10, 12, 15] },
          paint: { 'text-color': C.ink, 'text-halo-color': 'rgba(240,233,222,.95)', 'text-halo-width': 1.5 } },
      ],
    };
  }

  /* ---------------- Overlays: districts, mask, routes ---------------- */
  async function addOverlays() {
    // Bundled data first (works from file:// and any host); fall back to the JSON files.
    let districts, labels, mask, outline, roads;
    if (window.MIZO_GEO) ({ districts, labels, mask, outline, roads } = window.MIZO_GEO);
    else {
      const get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
      [districts, labels, mask, outline, roads] = await Promise.all([
        get('data/districts.geojson'), get('data/district-labels.geojson'),
        get('data/outside-mask.geojson'), get('data/state-outline.geojson'), get('data/roads.json'),
      ]);
    }

    map.addSource('mask', { type: 'geojson', data: mask });
    map.addSource('districts', { type: 'geojson', data: districts, promoteId: 'name' });
    map.addSource('district-labels', { type: 'geojson', data: labels });
    map.addSource('outline', { type: 'geojson', data: outline });

    const beforeLabels = 'peaks';
    map.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': C.ink, 'fill-opacity': 0.32 } }, beforeLabels);
    map.addLayer({ id: 'district-fill', type: 'fill', source: 'districts',
      paint: { 'fill-color': C.red, 'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.1, 0] } }, beforeLabels);
    map.addLayer({ id: 'district-line', type: 'line', source: 'districts',
      paint: { 'line-color': C.ink, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.8, 11, 1.6], 'line-dasharray': [2, 1.5], 'line-opacity': 0.7 } }, beforeLabels);
    map.addLayer({ id: 'outline-halo', type: 'line', source: 'outline', paint: { 'line-color': C.cream, 'line-width': 5, 'line-opacity': 0.7 } }, beforeLabels);
    map.addLayer({ id: 'outline', type: 'line', source: 'outline', paint: { 'line-color': C.red, 'line-width': 2.2 } }, beforeLabels);
    map.addLayer({ id: 'district-labels', type: 'symbol', source: 'district-labels', maxzoom: 10.5,
      layout: { 'text-field': ['get', 'name'], 'text-font': FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 10, 10, 13],
                'text-letter-spacing': 0.25, 'text-allow-overlap': false },
      paint: { 'text-color': C.red, 'text-halo-color': 'rgba(240,233,222,.92)', 'text-halo-width': 1.6 } });

    // District hover
    let hovered = null;
    map.on('mousemove', 'district-fill', (e) => {
      const id = e.features[0] && e.features[0].id;
      if (hovered !== null && hovered !== id) map.setFeatureState({ source: 'districts', id: hovered }, { hover: false });
      hovered = id;
      if (id != null) map.setFeatureState({ source: 'districts', id }, { hover: true });
    });
    map.on('mouseleave', 'district-fill', () => {
      if (hovered !== null) map.setFeatureState({ source: 'districts', id: hovered }, { hover: false });
      hovered = null;
    });

    /* ----- Routes ----- */
    const trainLine = STATIONS.map((s) => s.ll);
    const flights = ['CCU', 'GAU', 'IMF'].map((k) => line(arc(AIRPORTS[k].ll, AIRPORTS.AJL.ll, k === 'IMF' ? -0.25 : 0.16), { code: k }));
    const roadFeats = [
      line(roads.silchar.coords, { kind: 'main', name: 'Silchar → Aizawl' }),
      line(roads.agartala.coords, { kind: 'main', name: 'Agartala → Aizawl' }),
      line(roads.airport.coords, { kind: 'link', name: 'Lengpui → Aizawl' }),
      line(roads.sairang.coords, { kind: 'link', name: 'Sairang → Aizawl' }),
    ];
    map.addSource('route-train', { type: 'geojson', data: fc([line(trainLine)]) });
    map.addSource('route-flight', { type: 'geojson', data: fc(flights) });
    map.addSource('route-road', { type: 'geojson', data: fc(roadFeats) });
    map.addSource('stations', { type: 'geojson', data: fc(STATIONS.map((s) => point(s.ll, { name: s.name }))) });
    map.addSource('airports', { type: 'geojson', data: fc(Object.values(AIRPORTS).map((a) => point(a.ll, { name: `${a.name} (${a.code})` }))) });
    map.addSource('road-ends', { type: 'geojson', data: fc([
      point(roads.silchar.coords[0], { name: 'Silchar' }), point(roads.agartala.coords[0], { name: 'Agartala' }),
      point([92.7638, 24.5001], { name: 'Vairengte' }), point([92.6789, 24.2274], { name: 'Kolasib' }) ]) });

    const routeLayer = (id, src, color, width, dash) => {
      map.addLayer({ id: id + '-case', type: 'line', source: src, layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': C.cream, 'line-width': width + 3, 'line-opacity': 0 } });
      map.addLayer({ id, type: 'line', source: src, layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': color, 'line-width': width, 'line-opacity': 0.45, ...(dash ? { 'line-dasharray': dash } : {}) } });
    };
    routeLayer('route-road', 'route-road', C.red, 3);
    routeLayer('route-train', 'route-train', C.ink, 3.2, [2, 1.2]);
    routeLayer('route-flight', 'route-flight', C.blue, 2.4, [1.5, 1.5]);

    const pointLayer = (id, src, color) => {
      map.addLayer({ id, type: 'circle', source: src, layout: { visibility: 'none' },
        paint: { 'circle-radius': 5, 'circle-color': C.cream, 'circle-stroke-color': color, 'circle-stroke-width': 2.5 } });
      map.addLayer({ id: id + '-label', type: 'symbol', source: src, layout: { visibility: 'none',
          'text-field': ['get', 'name'], 'text-font': FONT_B, 'text-size': 12, 'text-anchor': 'left', 'text-offset': [0.8, 0], 'text-optional': true },
        paint: { 'text-color': C.ink, 'text-halo-color': 'rgba(240,233,222,.95)', 'text-halo-width': 1.6 } });
    };
    pointLayer('stations', 'stations', C.ink);
    pointLayer('airports', 'airports', C.blue);
    pointLayer('road-ends', 'road-ends', C.red);

    return { trainLine, flights, roads };
  }

  /* ---------------- Destination markers ---------------- */
  const MIN_ZOOM = { lammual: 10.3, museum: 10.3, solomon: 10.3, tuirihiau: 9.6 };

  function addMarkers() {
    for (const d of DESTINATIONS) {
      const cat = CATEGORIES[d.cats[0]];
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'pin';
      el.style.setProperty('--c', cat.color);
      el.setAttribute('aria-label', `${d.name} — ${cat.label}, ${d.district} district`);
      el.innerHTML = `<span class="pin__d" aria-hidden="true"></span><span class="pin__label">${d.name}</span>`;
      el.addEventListener('click', (e) => { e.stopPropagation(); openDestination(d.id); });
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(d.ll).addTo(map);
      el.setAttribute('aria-label', `${d.name} — ${cat.label}, ${d.district} district`); // MapLibre overwrites it
      el.dataset.id = d.id;
      markers.set(d.id, { marker, el, dest: d });
    }
    updateMarkerVisibility();
    map.on('zoom', updateMarkerVisibility);
  }

  function updateMarkerVisibility() {
    const z = map.getZoom();
    frame.classList.toggle('is-close', z >= 9);
    for (const { el, dest } of markers.values()) {
      const inCat = activeCat === 'all' || dest.cats.includes(activeCat);
      const zoomOk = z >= (MIN_ZOOM[dest.id] || 0) || dest.id === activeDest;
      const routeMode = !!activeRoute;
      el.classList.toggle('is-hidden', !inCat || !zoomOk || routeMode);
      el.classList.toggle('is-active', dest.id === activeDest);
      el.tabIndex = (!inCat || !zoomOk || routeMode) ? -1 : 0;
    }
  }

  /* ---------------- Filters & search ---------------- */
  function buildFilters() {
    const make = (key, label, color) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chipf'; b.dataset.cat = key;
      b.setAttribute('aria-pressed', String(key === activeCat));
      if (color) b.style.setProperty('--c', color);
      b.innerHTML = (color ? '<i aria-hidden="true"></i>' : '') + label;
      b.addEventListener('click', () => setCategory(key));
      filtersEl.appendChild(b);
    };
    make('all', 'All');
    for (const [k, v] of Object.entries(CATEGORIES)) make(k, v.label, v.color);
  }

  function setCategory(key) {
    activeCat = key;
    filtersEl.querySelectorAll('.chipf').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === key)));
    if (activeRoute) clearRoute();
    updateMarkerVisibility();
  }

  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let resultIdx = -1;
  function runSearch() {
    const q = norm(searchInput.value.trim());
    results.innerHTML = '';
    resultIdx = -1;
    if (!q) { results.hidden = true; searchInput.setAttribute('aria-expanded', 'false'); return; }
    const hits = DESTINATIONS.filter((d) => norm([d.name, d.alt || '', d.district].join(' ')).includes(q)).slice(0, 7);
    if (!hits.length) {
      results.innerHTML = '<li class="search__empty">No matching places yet</li>';
    } else {
      hits.forEach((d, i) => {
        const li = document.createElement('li');
        li.id = 'res-' + d.id; li.setAttribute('role', 'option');
        li.innerHTML = `<span class="search__dot" style="--c:${CATEGORIES[d.cats[0]].color}"></span><span><strong>${d.name}</strong><small>${d.district} district</small></span>`;
        li.addEventListener('mousedown', (e) => { e.preventDefault(); pickResult(d.id); });
        results.appendChild(li);
      });
    }
    results.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
  }
  function pickResult(id) {
    searchInput.value = '';
    runSearch();
    if (activeCat !== 'all' && !DESTINATIONS.find((d) => d.id === id).cats.includes(activeCat)) setCategory('all');
    openDestination(id);
  }
  searchInput.addEventListener('input', runSearch);
  searchInput.addEventListener('keydown', (e) => {
    const items = [...results.querySelectorAll('[role="option"]')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!items.length) return;
      e.preventDefault();
      resultIdx = (resultIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((li, i) => li.setAttribute('aria-selected', String(i === resultIdx)));
      searchInput.setAttribute('aria-activedescendant', items[resultIdx].id);
    } else if (e.key === 'Enter') {
      const li = items[Math.max(0, resultIdx)];
      if (li) { e.preventDefault(); pickResult(li.id.slice(4)); }
    } else if (e.key === 'Escape') {
      searchInput.value = ''; runSearch();
    }
  });
  searchInput.addEventListener('blur', () => setTimeout(() => { results.hidden = true; searchInput.setAttribute('aria-expanded', 'false'); }, 120));

  /* ---------------- Info card ---------------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const media = (src, alt, label, item = {}) => {
    if (!src) return `<figure class="infocard__media infocard__media--todo"><span>Photo to be supplied<small>${esc(label)}</small></span></figure>`;
    const cr = item.credit;
    const cap = [item.caption ? esc(item.caption) : '',
      cr ? `Photo: <a href="${cr.url}" target="_blank" rel="noopener">${esc(cr.by)}</a>, ${esc(cr.license)}` : ''].filter(Boolean).join(' · ');
    return `<figure class="infocard__media"><img src="${src}" alt="${esc(item.caption || alt)}" loading="lazy">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
  };
  const sourceLinks = (arr) => arr.map((u, i) => `<a href="${u}" target="_blank" rel="noopener">${i + 1}</a>`).join(' · ');

  function nearbyOf(d) {
    return DESTINATIONS.filter((o) => o.id !== d.id && !(MIN_ZOOM[o.id] && km(o.ll, d.ll) < 2))
      .map((o) => ({ o, k: km(d.ll, o.ll) })).sort((a, b) => a.k - b.k).slice(0, 3);
  }

  function showCard(html) {
    cardBody.innerHTML = html;
    card.hidden = false;
    cardBody.scrollTop = 0;
    requestAnimationFrame(() => card.classList.add('is-open'));
  }
  function hideCard() {
    card.classList.remove('is-open');
    card.hidden = true;
  }

  function openDestination(id) {
    const d = DESTINATIONS.find((x) => x.id === id);
    if (!d) return;
    if (activeRoute) clearRoute(false);
    activeDest = id;
    updateMarkerVisibility();
    const tags = d.cats.map((c) => `<span class="tag" style="--c:${CATEGORIES[c].color}">${CATEGORIES[c].label}</span>`).join('');
    const near = nearbyOf(d).map(({ o, k }) =>
      `<li><button type="button" data-goto="${o.id}">${o.name}<small>${Math.round(k)} km</small></button></li>`).join('');
    showCard(`
      ${media(d.photo, d.name, d.name, d)}
      <div class="infocard__text">
        <p class="infocard__kicker">${esc(d.district)} district</p>
        <h3 class="infocard__title">${esc(d.name)}</h3>
        ${d.alt ? `<p class="infocard__alt">${esc(d.alt)}</p>` : ''}
        <div class="infocard__tags">${tags}</div>
        <p>${esc(d.desc)}</p>
        <h4>Experiences</h4>
        <ul class="infocard__list">${d.activities.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
        ${d.bestTime ? `<h4>When to go</h4><p>${esc(d.bestTime)}</p>` : ''}
        ${d.note ? `<p class="infocard__note">${esc(d.note)}</p>` : ''}
        <h4>Nearby</h4>
        <ul class="infocard__near">${near}</ul>
        <p class="infocard__src">Sources: ${sourceLinks(d.sources)}</p>
      </div>`);
    flyTo(d.ll, d.id === 'aizawl' ? 11.2 : 11.6);
  }

  cardBody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-goto]');
    if (b) openDestination(b.dataset.goto);
  });
  $('#infoClose').addEventListener('click', () => {
    hideCard();
    if (activeRoute) clearRoute();
    activeDest = null;
    updateMarkerVisibility();
  });

  function cardPadding() {
    if (card.hidden) return { top: 40, bottom: 40, left: 40, right: 40 };
    return isNarrow()
      ? { top: 120, bottom: Math.round(frame.clientHeight * 0.5), left: 30, right: 30 }
      : { top: 60, bottom: 60, left: 40, right: Math.min(440, frame.clientWidth * 0.42) };
  }
  function flyTo(ll, zoom) {
    map.flyTo({ center: ll, zoom, pitch: 60, bearing: map.getBearing(), padding: cardPadding(),
      duration: reduceMotion ? 0 : 2400, essential: true });
  }

  /* ---------------- Routes ---------------- */
  const ROUTE_LAYERS = {
    train: { line: 'route-train', points: ['stations'] },
    flight: { line: 'route-flight', points: ['airports'] },
    road: { line: 'route-road', points: ['road-ends'] },
  };
  let routeGeo = null;

  function setRouteStyles(active) {
    for (const [k, v] of Object.entries(ROUTE_LAYERS)) {
      const on = active === k, any = !!active;
      map.setPaintProperty(v.line, 'line-opacity', any ? (on ? 1 : 0) : 0.45);
      map.setPaintProperty(v.line + '-case', 'line-opacity', on ? 0.9 : 0);
      for (const p of v.points) {
        map.setLayoutProperty(p, 'visibility', on ? 'visible' : 'none');
        map.setLayoutProperty(p + '-label', 'visibility', on ? 'visible' : 'none');
      }
    }
    vehicles.forEach((v) => v.el.classList.toggle('is-dim', !!active && active !== v.route));
    document.querySelectorAll('.routebtn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.route === active)));
  }

  function openRoute(key) {
    if (activeRoute === key) { clearRoute(); return; }
    activeRoute = key;
    activeDest = null;
    updateMarkerVisibility();
    setRouteStyles(key);
    const r = ROUTES[key];
    let extra = '';
    if (key === 'train') {
      extra = `<h4>Stations on the way</h4><ol class="infocard__stops">${STATIONS.map((s) =>
        `<li><strong>${s.name}</strong><small>${s.note}</small></li>`).join('')}</ol>`;
    } else if (key === 'flight') {
      extra = `<h4>Connecting airports</h4><ul class="infocard__stops">${['CCU', 'GAU', 'IMF'].map((c) =>
        `<li><strong>${AIRPORTS[c].name} (${c}) → Aizawl (AJL)</strong><small>${AIRPORTS[c].freq}</small></li>`).join('')}</ul>`;
    }
    showCard(`
      ${media(r.photo, r.title, r.title, r)}
      <div class="infocard__text">
        <p class="infocard__kicker">Getting here · ${r.kicker}</p>
        <h3 class="infocard__title">${r.title}</h3>
        ${r.text.map((t) => `<p>${esc(t)}</p>`).join('')}
        <dl class="infocard__facts">${r.facts.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
        ${extra}
        <p class="infocard__note">${esc(r.caveat)}</p>
        <p class="infocard__src">Sources: ${sourceLinks(r.sources)}</p>
      </div>`);
    const coords = key === 'train' ? routeGeo.trainLine
      : key === 'flight' ? routeGeo.flights.flatMap((f) => f.geometry.coordinates)
      : [...routeGeo.roads.silchar.coords, ...routeGeo.roads.agartala.coords];
    const b = coords.reduce((bb, c) => bb.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
    map.fitBounds(b, { padding: cardPadding(), pitch: 35, bearing: 0, duration: reduceMotion ? 0 : 2200, maxZoom: 9 });
  }

  function clearRoute(alsoCard = true) {
    activeRoute = null;
    setRouteStyles(null);
    if (alsoCard) hideCard();
    updateMarkerVisibility();
  }
  document.querySelectorAll('.routebtn').forEach((b) => b.addEventListener('click', () => openRoute(b.dataset.route)));

  /* ---------------- Vehicles travelling into Mizoram ---------------- */
  function addVehicles() {
    const sub = (arr, from, to) => arr.slice(Math.round(arr.length * from), Math.round(arr.length * to) + 1);
    const defs = [
      { route: 'train', icon: 'ico-train', label: 'Train to Sairang — show rail route',
        path: measure(routeGeo.trainLine.slice(4)), dur: 26000, rotate: false },
      { route: 'flight', icon: 'ico-plane', label: 'Flight to Lengpui — show air routes',
        path: measure(sub(routeGeo.flights[0].geometry.coordinates, 0.55, 1)), dur: 15000, rotate: true },
      { route: 'road', icon: 'ico-car', label: 'Road from Silchar — show road routes',
        path: measure(routeGeo.roads.silchar.coords), dur: 30000, rotate: false },
    ];
    for (const d of defs) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `vehicle vehicle--${d.route}`;
      el.setAttribute('aria-label', d.label);
      el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${d.icon}"/></svg>`;
      el.addEventListener('click', (e) => { e.stopPropagation(); openRoute(d.route); });
      const marker = new maplibregl.Marker({ element: el, anchor: 'center', rotationAlignment: 'viewport' })
        .setLngLat(d.path.line[0]).addTo(map);
      el.setAttribute('aria-label', d.label);
      vehicles.push({ ...d, el, marker, svg: el.querySelector('svg'), offset: Math.random() });
    }
  }

  let running = false, rafId = 0;
  function tick(now) {
    for (const v of vehicles) {
      const t = ((now / v.dur) + v.offset) % 1;
      const p = along(v.path, t);
      v.marker.setLngLat(p);
      if (v.rotate) {
        const q = along(v.path, Math.min(1, t + 0.01));
        const a = map.project(p), b = map.project(q);
        const ang = Math.atan2(b.x - a.x, -(b.y - a.y)) * 180 / Math.PI;
        v.svg.style.transform = `rotate(${ang}deg)`;
      }
    }
    rafId = requestAnimationFrame(tick);
  }
  function setRunning(on) {
    if (reduceMotion) {
      if (!running) vehicles.forEach((v) => v.marker.setLngLat(along(v.path, 0.6)));
      running = true;
      return;
    }
    if (on && !running) { running = true; rafId = requestAnimationFrame(tick); }
    if (!on && running) { running = false; cancelAnimationFrame(rafId); }
  }

  /* ---------------- Controls ---------------- */
  function homeView(animate = true) {
    // Frame the state (pitched view shows more to the north, so aim slightly south)
    const cam = map.cameraForBounds(MIZORAM_BOUNDS, { padding: isNarrow() ? 20 : { top: 30, bottom: 30, left: 200, right: 80 } });
    if (!cam) return;
    const c = maplibregl.LngLat.convert(cam.center);
    const opts = { center: [c.lng + (isNarrow() ? 0 : -0.15), c.lat + 0.12], zoom: cam.zoom + (isNarrow() ? 0.35 : 0.7),
                   pitch: HOME.pitch, bearing: HOME.bearing, padding: 0 };
    animate && !reduceMotion ? map.flyTo({ ...opts, duration: 2000 }) : map.jumpTo(opts);
  }

  function wireControls() {
    $('#ctlZoomIn').addEventListener('click', () => map.zoomIn());
    $('#ctlZoomOut').addEventListener('click', () => map.zoomOut());
    $('#ctlNorth').addEventListener('click', () => map.easeTo({ bearing: 0, duration: 800 }));
    const compass = $('#ctlCompass');
    map.on('rotate', () => { compass.style.transform = `rotate(${-map.getBearing()}deg)`; });
    const b3d = $('#ctl3d');
    b3d.addEventListener('click', () => {
      const on = b3d.getAttribute('aria-pressed') !== 'true';
      b3d.setAttribute('aria-pressed', String(on));
      if (on) { map.setTerrain({ source: 'dem', exaggeration: 1.5 }); map.easeTo({ pitch: HOME.pitch, duration: 900 }); }
      else { map.setTerrain(null); map.easeTo({ pitch: 0, duration: 900 }); }
    });
    $('#ctlReset').addEventListener('click', () => {
      hideCard(); activeDest = null;
      if (activeRoute) clearRoute();
      setCategory('all');
      homeView();
    });
    $('#ctlExpand').addEventListener('click', () => setExpanded(!frame.classList.contains('is-expanded')));
    $('#mapClose').addEventListener('click', () => setExpanded(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && frame.classList.contains('is-expanded')) setExpanded(false);
    });
  }

  let savedScroll = 0;
  function setExpanded(on) {
    const lenis = window.__lenis;
    if (on) {
      savedScroll = window.scrollY;
      frame.classList.add('is-expanded');
      document.body.classList.add('map-open');
      lenis && lenis.stop();
      map.cooperativeGestures.disable();
      $('#ctlExpand').setAttribute('aria-label', 'Exit full screen');
      $('#mapClose').focus();
    } else {
      frame.classList.remove('is-expanded');
      document.body.classList.remove('map-open');
      lenis && lenis.start();
      window.scrollTo(0, savedScroll);
      map.cooperativeGestures.enable();
      $('#ctlExpand').setAttribute('aria-label', 'Expand map to full screen');
      $('#ctlExpand').focus();
    }
    requestAnimationFrame(() => map.resize());
  }

  /* ---------------- Init (lazy, when the section approaches) ---------------- */
  function fail(msg) {
    loading.classList.add('is-error');
    loading.querySelector('.js-msg').textContent = msg;
  }

  async function init() {
    if (!window.maplibregl) return fail('The map library could not load. Check your connection and reload the page.');
    try {
      map = new maplibregl.Map({
        container: canvas,
        style: buildStyle(),
        bounds: MIZORAM_BOUNDS,
        maxBounds: [[86.5, 20.0], [96.5, 28.0]],
        minZoom: 5.5, maxZoom: 15.5,
        maxPitch: 75,
        cooperativeGestures: true,
        attributionControl: { compact: true },
        fadeDuration: 200,
      });
    } catch (err) {
      return fail('Your browser could not start the 3D map (WebGL is unavailable).');
    }
    window.__map = map;
    map.getCanvas().setAttribute('aria-label', 'Map of Mizoram. Use the controls to zoom and the list of places to explore.');

    let tileErrors = 0;
    map.on('error', (e) => {
      if (e && e.sourceId) tileErrors++;
      if (tileErrors > 25 && !map.loaded()) fail('Some map tiles could not load. Check your connection.');
    });

    map.on('load', async () => {
      map.setTerrain({ source: 'dem', exaggeration: 1.5 });
      homeView(false);
      try {
        routeGeo = await addOverlays();
      } catch (err) {
        console.error(err);
        fail('Map data files could not load.');
        return;
      }
      addMarkers();
      addVehicles();
      wireControls();
      setRunning(true);
      const done = () => loading.classList.add('is-done');
      map.once('idle', done);
      map.triggerRepaint();
      setTimeout(done, 5000);   // never leave the overlay up if tiles are slow
      // Pause animation when the map is off screen
      new IntersectionObserver(([e]) => setRunning(e.isIntersecting)).observe(frame);
      document.addEventListener('visibilitychange', () => setRunning(!document.hidden));
      map.on('click', () => { results.hidden = true; });
    });
  }

  buildFilters();
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { io.disconnect(); init(); }
  }, { rootMargin: '1200px 0px' });
  io.observe(frame);
})();
