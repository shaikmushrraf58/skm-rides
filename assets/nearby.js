/* SKM GROUP — shared "find nearby" engine for the Hotels and Restaurants pages.
   Free mode  : OpenStreetMap data (Overpass) on an OpenStreetMap map (Leaflet).
   Google mode: when assets/config.js has a googleMapsKey, Google Places (ratings, photos,
                hours, veg info) on a Google map, with extra OpenStreetMap places added in.
   Each page calls NEARBY.start({...}) with its own queries, filters and card layout. */
window.NEARBY = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = ((window.SKM_CONFIG || {}).googleMapsKey || '').trim();
  const SERVERS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
  const R = 6371, rad = d => d * Math.PI / 180;
  const dist = (a, b) => { const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const fmtKm = k => k < 1 ? Math.round(k * 1000) + ' m' : k.toFixed(k < 10 ? 1 : 0) + ' km';
  const norm = s => String(s || '').toLowerCase().replace(/\b(hotel|the|restaurant|resort|cafe|café|and|&)\b/g, '').replace(/[^a-z0-9]/g, '');

  // ---------- OpenStreetMap (free) ----------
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

  // town name for a point (for MakeMyTrip / Goibibo city pages)
  const townCache = {};
  async function townAt(lat, lon) {
    const k = lat.toFixed(2) + ',' + lon.toFixed(2);
    if (townCache[k]) return townCache[k];
    try {
      const j = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=en&lat=${lat}&lon=${lon}`)).json();
      const a = j.address || {};
      return (townCache[k] = a.city || a.town || a.village || a.municipality || '');
    } catch (e) { return ''; }
  }

  // ---------- Google ----------
  let gReady = null;
  function loadGoogle() {
    if (!KEY) return Promise.resolve(null);
    if (gReady) return gReady;
    gReady = new Promise((res, rej) => {
      window.__skmGm = () => res(window.google);
      window.gm_authFailure = () => rej(new Error('Google key refused'));
      const s = document.createElement('script');
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(KEY) + '&v=weekly&loading=async&language=en&region=IN&callback=__skmGm';
      s.async = true; s.onerror = () => rej(new Error('Google did not load'));
      document.head.appendChild(s);
    }).then(async g => { const lib = await g.maps.importLibrary('places'); return { g, Place: lib.Place, Rank: lib.SearchNearbyRankPreference }; });
    return gReady;
  }
  const BASE_FIELDS = ['id', 'displayName', 'location', 'types', 'primaryType', 'formattedAddress', 'googleMapsURI', 'rating', 'userRatingCount', 'photos', 'businessStatus'];
  async function googleSearch(gl, reqs, extraFields, center, radius) {
    const out = new Map();
    let fields = BASE_FIELDS.concat(extraFields);
    for (const r of reqs) {
      const req = Object.assign({ fields, locationRestriction: { center, radius: Math.min(radius, 50000) }, maxResultCount: 20 }, r,
        { rankPreference: r.rank === 'distance' ? gl.Rank.DISTANCE : gl.Rank.POPULARITY });
      delete req.rank;
      let res;
      try { res = await gl.Place.searchNearby(req); }
      catch (e) { // a field Google doesn't accept: retry with the basic set only
        if (fields !== BASE_FIELDS) { fields = BASE_FIELDS; req.fields = fields; res = await gl.Place.searchNearby(req); } else throw e;
      }
      (res.places || []).forEach(p => out.set(p.id, p));
    }
    return [...out.values()];
  }
  // open now, from the place's weekly hours and its UTC offset
  function openNow(p) {
    const oh = p.regularOpeningHours; if (!oh || !oh.periods || !oh.periods.length) return undefined;
    if (oh.periods.length === 1 && !oh.periods[0].close) return true;
    const off = p.utcOffsetMinutes != null ? p.utcOffsetMinutes : 330;
    const now = new Date(Date.now() + off * 60000), mins = now.getUTCDay() * 1440 + now.getUTCHours() * 60 + now.getUTCMinutes();
    const at = x => x.day * 1440 + x.hour * 60 + x.minute;
    return oh.periods.some(pr => { if (!pr.close) return true; let a = at(pr.open), b = at(pr.close); if (b <= a) b += 7 * 1440;
      return (mins >= a && mins < b) || (mins + 7 * 1440 >= a && mins + 7 * 1440 < b); });
  }
  function fromGoogle(p) {
    const loc = p.location; if (!loc) return null;
    const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat, lon = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
    const photo = p.photos && p.photos[0];
    let photoUrl = '', credit = null;
    if (photo) { try { photoUrl = photo.getURI({ maxWidth: 480, maxHeight: 320 }); } catch (e) {}
      const a = photo.authorAttributions && photo.authorAttributions[0]; if (a) credit = { name: a.displayName, uri: a.uri }; }
    const oh = p.regularOpeningHours;
    const today = oh && oh.weekdayDescriptions ? oh.weekdayDescriptions[(new Date().getDay() + 6) % 7] : '';
    const pr = p.priceRange && p.priceRange.startPrice ? p.priceRange : null;
    return {
      id: 'g' + p.id, lat, lon, name: p.displayName || '', t: {},
      g: { rating: p.rating, count: p.userRatingCount, level: p.priceLevel, photo: photoUrl, credit, web: p.websiteURI || '', phone: p.nationalPhoneNumber || '',
        maps: p.googleMapsURI || '', today: today ? today.replace(/^[^:]+:\s*/, '') : '', open: openNow(p), veg: p.servesVegetarianFood,
        delivery: p.hasDelivery, takeout: p.hasTakeout, outdoor: p.hasOutdoorSeating, types: p.types || [], primary: p.primaryType || '',
        address: p.formattedAddress || '', closed: p.businessStatus && p.businessStatus !== 'OPERATIONAL',
        price: pr ? { from: +(pr.startPrice.units || 0), to: pr.endPrice ? +(pr.endPrice.units || 0) : 0 } : null },
    };
  }

  // ---------- maps ----------
  function leafletMap(el) {
    const map = L.map(el, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    return {
      area(w, r) {
        layer.clearLayers();
        const dLat = r / 111.32, dLon = r / (111.32 * Math.cos(rad(w.lat)));
        map.fitBounds([[w.lat - dLat, w.lon - dLon], [w.lat + dLat, w.lon + dLon]], { padding: [10, 10] });
        L.circle([w.lat, w.lon], { radius: r * 1000, color: '#e0293f', weight: 1, fillOpacity: .04, interactive: false }).addTo(layer);
        L.circleMarker([w.lat, w.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#3ddc84', fillOpacity: 1 }).bindTooltip(esc(w.name)).addTo(layer);
      },
      marker(it, color, onClick) {
        const m = L.circleMarker([it.lat, it.lon], { radius: 7, weight: 2, color: '#0b0d12', fillColor: color, fillOpacity: 1 })
          .bindTooltip(esc(it.name)).on('click', onClick).addTo(layer);
        return { remove: () => layer.removeLayer(m), sel: on => { m.setStyle({ radius: on ? 11 : 7, color: on ? '#fff' : '#0b0d12' }); if (on) { m.bringToFront(); m.openTooltip(); } }, pan: () => map.panTo(m.getLatLng()) };
      },
    };
  }
  const DARK = [{ elementType: 'geometry', stylers: [{ color: '#1d2027' }] }, { elementType: 'labels.text.fill', stylers: [{ color: '#9aa3b2' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#0b0d12' }] }, { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2c313c' }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3a4152' }] }, { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
    { featureType: 'poi', stylers: [{ visibility: 'off' }] }, { featureType: 'transit', stylers: [{ visibility: 'off' }] }];
  function googleMap(el, g) {
    const map = new g.maps.Map(el, { styles: DARK, mapTypeControl: false, streetViewControl: false, fullscreenControl: true, gestureHandling: 'cooperative', clickableIcons: false });
    let shapes = [];
    const dot = (color, big) => ({ path: g.maps.SymbolPath.CIRCLE, scale: big ? 10 : 7, fillColor: color, fillOpacity: 1, strokeColor: big ? '#fff' : '#0b0d12', strokeWeight: 2 });
    return {
      area(w, r) {
        shapes.forEach(s => s.setMap(null)); shapes = [];
        const c = new g.maps.Circle({ map, center: { lat: w.lat, lng: w.lon }, radius: r * 1000, strokeColor: '#e0293f', strokeWeight: 1, fillOpacity: .04, clickable: false });
        shapes.push(c, new g.maps.Marker({ map, position: { lat: w.lat, lng: w.lon }, title: w.name, icon: dot('#3ddc84'), zIndex: 1 }));
        map.fitBounds(c.getBounds(), 10);
      },
      marker(it, color, onClick) {
        const m = new g.maps.Marker({ map, position: { lat: it.lat, lng: it.lon }, title: it.name, icon: dot(color), zIndex: 2 });
        m.addListener('click', onClick);
        return { remove: () => m.setMap(null), sel: on => { m.setIcon(dot(color, on)); m.setZIndex(on ? 9 : 2); }, pan: () => map.panTo(m.getPosition()) };
      },
    };
  }

  // ---------- the page ----------
  function start(cfg) {
    const XY = window.SKM_XY || {}, P = SKM.PLACES;
    let where = null, items = [], map = null, gl = null, markers = {}, selId = null, loadNo = 0, mode = 'free', loading = false;

    // where: state + place, search, trip stops, near me
    const stateSel = $('nbState'), placeSel = $('nbPlace');
    Object.keys(P).filter(id => id !== 'dd').sort((a, b) => P[a][0].localeCompare(P[b][0]))
      .forEach(id => stateSel.insertAdjacentHTML('beforeend', `<option value="${id}">${esc(P[id][0])}</option>`));
    // every place to ride in the state (assets/ride-places.js); the short must-visit list if that cannot load
    let opts = [];
    stateSel.onchange = async () => {
      const id = stateSel.value;
      try { if (id && SKM.ride) await SKM.ride(); } catch (e) {}
      if (id !== stateSel.value) return;
      opts = !id ? [] : window.SKM_RIDE && SKM_RIDE[id]
        ? SKM_RIDE[id].filter(p => p[5] != null).map(p => ({ name: p[0], lat: p[5], lon: p[6] }))
        : P[id][3].map(x => { const [t, l] = x.split('|'); return XY[t] ? { name: l || t, lat: XY[t][0], lon: XY[t][1] } : null; }).filter(Boolean);
      placeSel.innerHTML = '<option value="">Choose a place…</option>' + opts.map((o, i) => `<option value="${i}">${esc(o.name)}</option>`).join('');
      placeSel.disabled = !id;
    };
    placeSel.onchange = () => { const o = opts[placeSel.value]; if (!o) return;
      setWhere({ name: o.name, sub: P[stateSel.value][0], lat: o.lat, lon: o.lon }); };
    try {
      const trip = JSON.parse(localStorage.getItem('skm-custom-trip'));
      if (trip && trip.stops && trip.stops.length) {
        $('nbTrip').hidden = false;
        $('nbTripChips').innerHTML = trip.stops.map((s, i) => `<button type="button" class="chip" data-i="${i}">${i + 1}. ${esc(s.name)}</button>`).join('');
        $('nbTripChips').querySelectorAll('.chip').forEach(b => b.onclick = () => { const s = trip.stops[b.dataset.i]; setWhere({ name: s.name, sub: 'From your trip', lat: s.lat, lon: s.lon }); });
      }
    } catch (e) {}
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

    async function setWhere(w) {
      where = w; try { sessionStorage.setItem('nb-where-' + cfg.kind, JSON.stringify(w)); } catch (e) {}
      $('nbWhere').innerHTML = `<b>${esc(w.name)}</b>${w.sub ? ' · ' + esc(w.sub) : ''}`;
      load();
      if (cfg.onWhere) { const t = await townAt(w.lat, w.lon); if (!w.town) w.town = t; if (where === w && !loading) cfg.onWhere(w); }
    }
    const status = msg => { $('nbStatus').innerHTML = msg; };

    async function ensureMap() {
      if (map) return;
      if (KEY) {
        try { gl = await loadGoogle(); map = googleMap($('nbMap'), gl.g); mode = 'google'; return; }
        catch (e) { console.warn('Google Maps unavailable, using OpenStreetMap:', e.message); gl = null; }
      }
      map = leafletMap($('nbMap')); mode = 'free';
    }

    async function load() {
      const my = ++loadNo, r = +$('nbRadius').value; loading = true; items = [];
      status(`<span class="spin"></span> Looking for ${cfg.noun} within ${r} km of ${esc(where.name)}…`);
      $('nbList').innerHTML = '';
      await ensureMap(); if (my !== loadNo) return;
      Object.values(markers).forEach(m => m.remove()); markers = {};
      map.area(where, r);
      const [osm, goo] = await Promise.allSettled([
        overpass(cfg.query(where.lat, where.lon, r * 1000)),
        gl ? googleSearch(gl, cfg.google.requests, cfg.google.fields, { lat: where.lat, lng: where.lon }, r * 1000) : Promise.resolve([]),
      ]);
      if (my !== loadNo) return;
      loading = false;
      if (osm.status === 'rejected' && (goo.status === 'rejected' || !gl)) {
        status(`The map data service is busy right now. <button type="button" class="linkbtn" id="nbRetry">Try again</button>`);
        $('nbRetry').onclick = load; return;
      }
      if (goo.status === 'rejected') console.warn('Google Places failed:', goo.reason);
      const fromOsm = (osm.value || []).map(e => {
        const lat = e.lat != null ? e.lat : e.center && e.center.lat, lon = e.lon != null ? e.lon : e.center && e.center.lon;
        if (lat == null || !e.tags || !e.tags.name) return null;
        return { id: e.type[0] + e.id, lat, lon, t: e.tags, name: e.tags['name:en'] || e.tags.name };
      }).filter(Boolean);
      const fromG = (goo.value || []).map(fromGoogle).filter(it => it && !it.g.closed);
      // merge: a Google place and an OSM place with a similar name within 150 m are the same place
      const used = new Set();
      fromG.forEach(gi => {
        const n = norm(gi.name), m = fromOsm.find(o => !used.has(o.id) && dist(o, gi) < 0.15 && n && (norm(o.name).includes(n.slice(0, 6)) || n.includes(norm(o.name).slice(0, 6))));
        if (m) { used.add(m.id); gi.t = m.t; }
      });
      items = fromG.concat(fromOsm.filter(o => !used.has(o.id)));
      items.forEach(it => { it.km = dist(where, it); cfg.enrich && cfg.enrich(it); });
      $('nbSource').innerHTML = fromG.length ? 'Ratings, photos and hours from <b>Google</b>; more places from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>.' : '';
      // the town most of these places list in their address (better than a district name for booking sites)
      const tc = {}; items.forEach(it => { const c = it.t['addr:city'] || (it.g && it.g.address ? (it.g.address.split(',').slice(-3, -2)[0] || '').replace(/\d+/g, '').trim() : ''); if (c) tc[c] = (tc[c] || 0) + 1; });
      const best = Object.entries(tc).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] >= 2) where.town = best[0];
      cfg.onData && cfg.onData(items, !!fromG.length);
      if (cfg.onWhere && where.town) cfg.onWhere(where);
      render();
    }

    function render() {
      if (!where || loading) return;
      if (!items.length) { status(`No ${cfg.noun} found within ${$('nbRadius').value} km. Try a bigger distance.`); $('nbList').innerHTML = ''; return; }
      const shown = cfg.filter(items).sort(cfg.sort());
      status(`<b>${shown.length}</b> of ${items.length} ${cfg.noun} within ${$('nbRadius').value} km of ${esc(where.name)}`);
      Object.values(markers).forEach(m => m.remove()); markers = {};
      shown.forEach(it => { markers[it.id] = map.marker(it, cfg.color(it), () => select(it.id, true)); });
      $('nbList').innerHTML = shown.length ? shown.slice(0, 150).map(it => `<article class="card${it.id === selId ? ' sel' : ''}${it.g && it.g.photo ? ' has-ph' : ''}" id="c-${it.id}" data-id="${it.id}">${cfg.card(it, fmtKm(it.km))}</article>`).join('')
        + (shown.length > 150 ? `<p class="hint">Showing the first 150. Use a smaller distance or more filters to see others.</p>` : '')
        : '<p class="empty">Nothing matches these filters. Try turning some off.</p>';
      $('nbList').querySelectorAll('.card').forEach(c => c.addEventListener('click', e => { if (!e.target.closest('a,button')) select(c.dataset.id, false); }));
    }
    function select(id, scroll) {
      selId = id;
      document.querySelectorAll('#nbList .card').forEach(c => c.classList.toggle('sel', c.dataset.id === id));
      Object.entries(markers).forEach(([k, m]) => m.sel(k === id));
      const m = markers[id]; if (m && !scroll) m.pan();
      if (scroll) { const c = $('c-' + id); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    }

    try { const w = JSON.parse(sessionStorage.getItem('nb-where-' + cfg.kind)); if (w) setWhere(w); } catch (e) {}
    return { render, get where() { return where; }, get google() { return mode === 'google'; } };
  }

  // shared bits for cards
  const stars = r => { const f = Math.round(r * 2) / 2; return '★'.repeat(Math.floor(f)) + (f % 1 ? '½' : ''); };
  function googleBits(it) {
    const g = it.g; if (!g) return { photo: '', rating: '' };
    return {
      photo: g.photo ? `<div class="ph" style="background-image:url('${esc(g.photo)}')">${g.credit ? `<a class="credit" href="${esc(g.credit.uri || '#')}" target="_blank" rel="noopener">© ${esc(g.credit.name)}</a>` : ''}</div>` : '',
      rating: g.rating ? `<span class="rate" title="${g.rating} out of 5 on Google"><b>${g.rating.toFixed(1)}</b> <span class="st">${stars(g.rating)}</span> <small>(${(g.count || 0).toLocaleString('en-IN')})</small></span>` : '',
    };
  }
  return { start, esc, googleBits, hasGoogle: !!KEY };
})();
