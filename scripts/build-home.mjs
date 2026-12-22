// Builds the homepage (index.html) from data/home.mjs and scripts/home.template.html.
// Run after editing the content: node scripts/build-home.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { PHOTOS, VIDEOS, AROUND, LANDSCAPES, PLACES } from '../data/home.mjs';

const root = new URL('../', import.meta.url);
const CM = 'https://upload.wikimedia.org/wikipedia/commons/';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const file = p => p.split('/').pop();
const page = p => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file(p));
const thumb = (p, w) => `${CM}thumb/${enc(p)}/${w}px-${encodeURIComponent(file(p))}.webp`;
const STD = [330, 500, 960, 1280, 1920];                  // the thumbnail widths Wikimedia serves
const used = new Map();
const photo = key => { const f = PHOTOS[key]; if (!f) throw new Error('No photo: ' + key); used.set(f[0], f); return f; };
const srcset = ([p, w], max = 1920) => STD.filter(x => x < w && x <= max).map(x => `${thumb(p, x)} ${x}w`).join(', ');
const img = (key, alt, sizes, max = 1280, extra = 'loading="lazy"') => {
  const f = photo(key);
  return `<img ${extra} decoding="async" width="${f[1]}" height="${f[2]}" alt="${esc(alt)}" sizes="${sizes}" src="${thumb(f[0], 960 < f[1] ? 960 : 500)}" srcset="${srcset(f, max)}">`;
};

const P = PLACES.map((r, i) => ({ id: r[0], name: r[1], ut: r[2] === 'U', cap: r[3], at: r[4], n: r[2] === 'U' ? i - 27 : i + 1 }));
if (P.filter(p => !p.ut).length !== 28 || P.length !== 36) throw new Error('Expected 28 states and 8 Union Territories');

/* photographs beside the map */
const beside = ([key, land, place]) => `<figure>${img(key, `${land}: ${place}`, '(max-width:1000px) 46vw, 22vw', 960)}<figcaption><b>${esc(land)}</b> ${esc(place)}</figcaption></figure>`;

/* landscapes: {{mountains.0}} in the template is the first mountain photo; sizes come from the template as {{mountains.0|40vw}} */
const shot = (group, i, size, max) => {
  const x = LANDSCAPES[group]?.[i]; if (!x) throw new Error(`No landscape ${group}.${i}`);
  return `<figure class="${group[0]}${+i + 1}">${img(x[0], `${x[1]}, ${x[2]}`, `(max-width:760px) 100vw, ${size}`, +max || 1280)}<figcaption><b>${esc(x[1])}</b> ${esc(x[2])}</figcaption></figure>`;
};

/* films: one player; the list swaps what it plays */
const vsrc = (p, q) => `${CM}transcoded/${enc(p)}/${encodeURIComponent(file(p))}.${q}.vp9.webm`;
const poster = (p, w) => `${CM}thumb/${enc(p)}/${w}px--${encodeURIComponent(file(p))}.jpg`;
const V0 = VIDEOS[0], part = v => v[5] || '';
const player = `<video id="film" controls playsinline preload="none" width="1280" height="720" data-poster="${poster(V0[0], 960)}" aria-label="${esc(V0[1])}"><source src="${vsrc(V0[0], '480p') + part(V0)}" type="video/webm"><source src="${CM + enc(V0[0]) + part(V0)}" type="video/webm"></video>`;
const reel = VIDEOS.map(([p, t, d, , , cut = ''], i) => `<li><button type="button" aria-pressed="${!i}" data-v="${vsrc(p, '') + cut}" data-o="${CM + enc(p) + cut}" data-p="${poster(p, 960)}"><img loading="lazy" decoding="async" src="${poster(p, 330)}" width="330" height="186" alt=""><span><b>${esc(t)}</b> ${esc(d)}</span></button></li>`).join('');

/* the 36: each one is its own outline, cut from a photograph taken there */
const tile = p => `<li><a href="/states/#${p.id}" data-id="${p.id}" data-at="${esc(p.at)}" data-img="${thumb(photo(p.id)[0], 0)}"><span class="shape"></span><b><i>${p.n}</i> ${esc(p.name)}</b></a></li>`;

const T = readFileSync(new URL('scripts/home.template.html', root), 'utf8');
const hero = photo('shinkuloops');
const parts = {
  HERO_SET: srcset(hero), HERO: img('shinkuloops', 'Hairpin road climbing towards the snow peaks below Shinku La, Himachal Pradesh', '(max-aspect-ratio:3/2) 150vh, 100vw', 1920, 'fetchpriority="high"'),
  OG: `${CM}thumb/${enc(hero[0])}/1280px-${encodeURIComponent(file(hero[0]))}`,
  WEST: AROUND.slice(0, 5).map(beside).join(''), EAST: AROUND.slice(5).map(beside).join(''),
  PLAYER: player, REEL: reel,
  RIDE: img('zulukroad', 'Hairpin road at Zuluk, Sikkim, above a sea of cloud at sunrise', '100vw', 1920),
  STATES: P.filter(p => !p.ut).map(tile).join(''), UTS: P.filter(p => p.ut).map(tile).join(''),
  YEAR: new Date().getFullYear(),
};
let html = T.replace(/\{\{(\w+)\.(\d)\|(\w+)(?:\|(\d+))?\}\}/g, (_, g, i, s, m) => shot(g, i, s, m))
  .replace(/\{\{(\w+)\}\}/g, (m, k) => { if (k === 'CREDITS') return m; if (!(k in parts)) throw new Error('Unknown part ' + k); return parts[k]; });
const credits = [...used.values()].map(f => `<li><a href="${page(f[0])}">${esc(file(f[0]).replace(/\.\w+$/, '').replace(/_/g, ' '))}</a>, ${esc(f[3])}, ${f[4]}</li>`)
  .concat(VIDEOS.map(v => `<li><a href="${page(v[0])}">${esc(v[1])} (video)</a>, ${esc(v[3])}, ${v[4]}</li>`))
  .concat('<li>State and Union Territory boundaries: <a href="https://github.com/udit-001/india-maps-data">india-maps-data</a></li>').join('');
html = html.replace('{{CREDITS}}', () => credits);
writeFileSync(new URL('index.html', root), html);
console.log('index.html', html.length, 'bytes,', used.size, 'photos');
