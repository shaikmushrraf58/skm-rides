/* SKM GROUP — shared "find nearby" engine for the Hotels and Restaurants pages.
   Live data: OpenStreetMap (via Overpass). Map: Leaflet + CARTO tiles.
   Each page calls NEARBY.start({...}) with its own query, filters and card layout. */
window.NEARBY = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SERVERS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
  const R = 6371, rad = d => d * Math.PI / 180;
  const dist = (a, b) => { const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const fmtKm = k => k < 1 ? Math.round(k * 1000) + ' m' : k.toFixed(k < 10 ? 1 : 0) + ' km';

  // ask each server in turn; the first good answer wins
  async function overpass(q) {
    const key = 'nb:' + q;
    try { const c = sessionStorage.getItem(key); if (c) return JSON.parse(c); } catch (e) {}
    let lastErr;
    for (const url of SERVERS) {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
      try {
        const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), signal: ctl.signal });
        const txt = await r.text(); clearTimeout(t);
        if (!r.ok || txt[0] !== '{') throw new Error('busy');
        const els = JSON.parse(txt).elements || [];
        try { sessionStorage.setItem(key, JSON.stringify(els)); } catch (e) {}
        return els;
      } catch (e) { clearTimeout(t); lastErr = e; }
    }
    throw lastErr || new Error('no server');
  }

  function start(cfg) {
    const XY = window.SKM_XY || {}, P = SKM.PLACES;
    let where = null, items = [], map = null, layer = null, markers = {}, selId = null;

    // ---------- where: state + place, search, trip stops, near me ----------
    const stateSel = $('nbState'), placeSel = $('nbPlace');
    Object.keys(P).filter(id => id !== 'dd').sort((a, b) => P[a][0].localeCompare(P[b][0]))
      .forEach(id => stateSel.insertAdjacentHTML('beforeend', `<option value="${id}">${esc(P[id][0])}</option>`));
    stateSel.onchange = () => {
      const id = stateSel.value;
      placeSel.innerHTML = '<option value="">Choose a place…</option>' + (id ? P[id][3].map(x => { const [t, l] = x.split('|'); return XY[t] ? `<option value="${esc(t)}">${esc(l || t)}</option>` : ''; }).join('') : '');
      placeSel.disabled = !id;
    };
    placeSel.onchange = () => { const t = placeSel.value; if (!t) return; const opt = placeSel.selectedOptions[0];
      setWhere({ name: opt.textContent, sub: P[stateSel.value][0], lat: XY[t][0], lon: XY[t][1] }); };

    // trip planner stops
    try {
      const trip = JSON.parse(localStorage.getItem('skm-custom-trip'));
      if (trip && trip.stops && trip.stops.length) {
        $('nbTrip').hidden = false;
        $('nbTripChips').innerHTML = trip.stops.map((s, i) => `<button type="button" class="chip" data-i="${i}">${i + 1}. ${esc(s.name)}</button>`).join('');
        $('nbTripChips').querySelectorAll('.chip').forEach(b => b.onclick = () => { const s = trip.stops[b.dataset.i]; setWhere({ name: s.name, sub: 'From your trip', lat: s.lat, lon: s.lon }); });
      }
    } catch (e) {}

    // search any place (Wikipedia pages that have a location)
    $('nbSearch').onsubmit = async e => {
      e.preventDefault();
      const q = $('nbQ').value.trim(); if (!q) return;
      const box = $('nbResults'); box.innerHTML = '<p class="hint">Searching…</p>';
      try {
        const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=10&prop=coordinates|description&gsrsearch=' + encodeURIComponent(q + ' India');
        const j = await (await fetch(url)).json();
        const pages = Object.values((j.query && j.query.pages) || {}).filter(p => p.coordinates && p.coordinates[0])
          .map(p => ({ name: p.title.replace(/,.*$/, ''), sub: p.description || '', lat: p.coordinates[0].lat, lon: p.coordinates[0].lon, index: p.index }))
          .filter(p => p.lat > 6 && p.lat < 37.5 && p.lon > 68 && p.lon < 97.5).sort((a, b) => a.index - b.index).slice(0, 6);
        box.innerHTML = pages.length ? pages.map((p, i) => `<button type="button" class="chip" data-i="${i}">${esc(p.name)}<small>${esc(p.sub)}</small></button>`).join('') : '<p class="hint">Nothing found. Try a nearby town.</p>';
        box.querySelectorAll('.chip').forEach(b => b.onclick = () => { box.innerHTML = ''; setWhere(pages[b.dataset.i]); });
      } catch (err) { box.innerHTML = '<p class="hint">Search is not available right now.</p>'; }
    };

    $('nbNear').onclick = () => {
      if (!navigator.geolocation) return;
      $('nbNear').textContent = 'Finding you…';
      navigator.geolocation.getCurrentPosition(p => { $('nbNear').textContent = '📍 Near me'; setWhere({ name: 'Near you', sub: 'Your location', lat: p.coords.latitude, lon: p.coords.longitude }); },
        () => { $('nbNear').textContent = '📍 Near me'; status('Location is turned off. Choose a place instead.'); }, { timeout: 10000 });
    };
    $('nbRadius').onchange = () => where && load();

    function setWhere(w) {
      where = w; try { sessionStorage.setItem('nb-where-' + cfg.kind, JSON.stringify(w)); } catch (e) {}
      $('nbWhere').innerHTML = `<b>${esc(w.name)}</b>${w.sub ? ' · ' + esc(w.sub) : ''}`;
      cfg.onWhere && cfg.onWhere(w);
      load();
    }

    // ---------- load + map ----------
    const status = msg => { $('nbStatus').innerHTML = msg; };
    async function load() {
      const r = +$('nbRadius').value;
      status(`<span class="spin"></span> Looking for ${cfg.noun} within ${r} km of ${esc(where.name)}…`);
      $('nbList').innerHTML = ''; ensureMap(); layer.clearLayers(); markers = {};
      const dLat = r / 111.32, dLon = r / (111.32 * Math.cos(rad(where.lat)));
      map.fitBounds([[where.lat - dLat, where.lon - dLon], [where.lat + dLat, where.lon + dLon]], { padding: [10, 10] });
      L.circle([where.lat, where.lon], { radius: r * 1000, color: '#e0293f', weight: 1, fillOpacity: .04, interactive: false }).addTo(layer);
      L.circleMarker([where.lat, where.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#3ddc84', fillOpacity: 1 }).bindTooltip(where.name).addTo(layer);
      try {
        const els = await overpass(cfg.query(where.lat, where.lon, r * 1000));
        items = els.map(e => {
          const lat = e.lat != null ? e.lat : e.center && e.center.lat, lon = e.lon != null ? e.lon : e.center && e.center.lon;
          if (lat == null || !e.tags || !e.tags.name) return null;
          const it = { id: e.type[0] + e.id, lat, lon, t: e.tags, name: e.tags['name:en'] || e.tags.name };
          it.km = dist(where, it); cfg.enrich && cfg.enrich(it); return it;
        }).filter(Boolean);
        cfg.onData && cfg.onData(items);
        render();
      } catch (e) {
        status(`The map data service is busy right now. <button type="button" class="linkbtn" id="nbRetry">Try again</button>`);
        $('nbRetry').onclick = load;
      }
    }
    function ensureMap() {
      if (map) return;
      map = L.map('nbMap', { scrollWheelZoom: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(map);
      layer = L.layerGroup().addTo(map);
    }

    function render() {
      if (!items.length && where) { status(`No ${cfg.noun} found within ${$('nbRadius').value} km. Try a bigger distance.`); }
      const shown = cfg.filter(items).sort(cfg.sort());
      if (items.length) status(`<b>${shown.length}</b> of ${items.length} ${cfg.noun} within ${$('nbRadius').value} km of ${esc(where.name)}`);
      Object.values(markers).forEach(m => layer.removeLayer(m)); markers = {};
      shown.forEach(it => {
        const m = L.circleMarker([it.lat, it.lon], Object.assign({ radius: 7, weight: 2, color: '#0b0d12', fillOpacity: 1 }, cfg.markerStyle(it)))
          .bindTooltip(esc(it.name)).on('click', () => select(it.id, true));
        m.addTo(layer); markers[it.id] = m;
      });
      $('nbList').innerHTML = shown.slice(0, 150).map(it => `<article class="card${it.id === selId ? ' sel' : ''}" id="c-${it.id}" data-id="${it.id}">${cfg.card(it, fmtKm(it.km))}</article>`).join('')
        + (shown.length > 150 ? `<p class="hint">Showing the nearest 150. Pick a smaller distance or more filters to see others.</p>` : '');
      $('nbList').querySelectorAll('.card').forEach(c => c.addEventListener('click', e => { if (!e.target.closest('a,button')) select(c.dataset.id, false); }));
    }
    function select(id, scroll) {
      selId = id;
      document.querySelectorAll('#nbList .card').forEach(c => c.classList.toggle('sel', c.dataset.id === id));
      Object.entries(markers).forEach(([k, m]) => m.setStyle({ radius: k === id ? 11 : 7, color: k === id ? '#fff' : '#0b0d12' }));
      const m = markers[id]; if (m) { m.bringToFront(); if (!scroll) map.panTo(m.getLatLng()); m.openTooltip(); }
      if (scroll) { const c = $('c-' + id); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    }

    // restore the last place for this page
    try { const w = JSON.parse(sessionStorage.getItem('nb-where-' + cfg.kind)); if (w) setWhere(w); } catch (e) {}
    return { render, get where() { return where; } };
  }

  return { start, esc, overpass };
})();
