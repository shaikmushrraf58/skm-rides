// Builds the homepage (index.html) and the map panel data (assets/home-atlas.js) from data/home.mjs.
// Run after editing the content: node scripts/build-home.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { PHOTOS, VIDEOS, LANDSCAPES, PLACES } from '../data/home.mjs';

const root = new URL('../', import.meta.url);
const CM = 'https://upload.wikimedia.org/wikipedia/commons/';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const file = p => p.split('/').pop();
const page = p => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file(p));
const thumb = (p, w) => `${CM}thumb/${enc(p)}/${w}px-${encodeURIComponent(file(p))}.webp`;
const STD = [500, 960, 1280, 1920];                       // the thumbnail widths Wikimedia serves
const srcset = ([p, w], max = 1920) => STD.filter(x => x < w && x <= max).map(x => `${thumb(p, x)} ${x}w`).join(', ');
const img = (key, alt, sizes, max = 1280, extra = 'loading="lazy"') => {
  const f = PHOTOS[key]; if (!f) throw new Error('No photo: ' + key);
  return `<img ${extra} decoding="async" width="${f[1]}" height="${f[2]}" alt="${esc(alt)}" sizes="${sizes}" src="${thumb(f[0], f[1] > 960 ? 960 : 500)}" srcset="${srcset(f, max)}">`;
};

const P = PLACES.map((r, i) => ({ n: i + 1, id: r[0], name: r[1], type: r[2] === 'S' ? 'State' : 'Union Territory', cap: r[3], at: r[4], short: r[5], geo: r[6], nat: r[7], tour: r[8], roads: r[9] }));
if (P.filter(p => p.type === 'State').length !== 28 || P.length !== 36) throw new Error('Expected 28 states and 8 Union Territories');
const list = s => s.split(', ').map(x => `<li>${esc(x)}</li>`).join('');

/* ---- map panel ---- */
const panel = p => `<figure>${img(p.id, `${p.at}, ${p.name}`, '(max-width:900px) 92vw, 40vw')}<figcaption>${esc(p.at)}</figcaption></figure>
<div class="p-body"><h3>${esc(p.name)}</h3>
<p class="p-meta"><span>${p.type}, ${p.n} of 36</span><span>Capital: ${esc(p.cap)}</span></p>
<p>${esc(p.geo)}</p>
<dl><div><dt>Natural landscapes</dt><dd><ul>${list(p.nat)}</ul></dd></div><div><dt>Roads and destinations</dt><dd><ul>${list(p.roads)}</ul></dd></div></dl>
<p class="p-tour"><strong>On a motorcycle.</strong> ${esc(p.tour)}</p>
<a class="link" href="/states/#${p.id}">Open the ${esc(p.name)} guide</a></div>`;

/* ---- magazine index: rows of one feature, three, two ---- */
const guide = p => `<h3><a href="/states/#${p.id}">${esc(p.name)}</a></h3><p class="cap">Capital: ${esc(p.cap)}</p><p>${esc(p.short)}</p><a class="link" href="/states/#${p.id}" aria-label="Explore ${esc(p.name)}">Explore more</a>`;
const entry = (p, cls, sizes) => `<article class="${cls}" id="t-${p.id}"><div class="ph">${img(p.id, `${p.at}, ${p.name}`, sizes, cls.startsWith('feat') ? 1920 : 1280)}</div><div class="tx">${guide(p)}</div></article>`;
function magazine(items) {
  const out = []; let i = 0, k = 0;
  while (i < items.length) {
    const flip = k % 2 ? ' flip' : '';
    out.push(entry(items[i++], 'feat' + flip, '(max-width:760px) 92vw, 64vw'));
    const three = items.slice(i, i += 3); if (three.length) out.push(`<div class="trio${flip}">${three.map(p => entry(p, 'it', '(max-width:760px) 92vw, 31vw')).join('')}</div>`);
    if (items.length - i === 0) break;
    if (items.length - i === 4) { k++; continue; }
    const two = items.slice(i, i += 2); if (two.length) out.push(`<div class="duo${flip}">${two.map(p => entry(p, 'it', '(max-width:760px) 92vw, 50vw')).join('')}</div>`);
    k++;
  }
  return out.join('\n');
}

/* ---- landscapes ---- */
const shot = ([key, ratio, place, where], n) => `<figure style="--r:${ratio}">${img(key, `${place}, ${where}`, `(max-width:760px) 92vw, ${Math.round(92 / n) + 8}vw`, n === 1 ? 1920 : 1280)}<figcaption><b>${esc(place)}</b> ${esc(where)}</figcaption></figure>`;
const landscapes = LANDSCAPES.map(([t, d, rows]) => `<section class="land"><header><h3>${t}</h3><p>${esc(d)}</p></header>${rows.map(r => `<div class="row">${r.map(x => shot(x, r.length)).join('')}</div>`).join('')}</section>`).join('\n');

/* ---- film ---- */
const vsrc = (p, q) => `${CM}transcoded/${enc(p)}/${encodeURIComponent(file(p))}.${q}.vp9.webm`;
const poster = p => `${CM}thumb/${enc(p)}/960px--${encodeURIComponent(file(p))}.jpg`;
const film = ([p, t, d], i) => `<figure class="film${i ? '' : ' main'}"><video controls playsinline preload="none" width="1920" height="1080" data-poster="${poster(p)}" aria-label="${esc(t)}. ${esc(d)}"><source src="${vsrc(p, i ? '480p' : '720p')}" type="video/webm"><source src="${CM + enc(p)}" type="video/webm"><a href="${page(p)}">Watch ${esc(t)}</a></video><figcaption><b>${esc(t)}</b> ${esc(d)}</figcaption></figure>`;
const still = (key, place, where) => `<figure class="still">${img(key, `${place}, ${where}`, '(max-width:760px) 92vw, 46vw')}<figcaption><b>${esc(place)}</b> ${esc(where)}</figcaption></figure>`;

/* ---- photo credits ---- */
const used = new Map(); Object.entries(PHOTOS).forEach(([, f]) => used.set(f[0], f));
const credits = [...used.values()].map(f => `<li><a href="${page(f[0])}">${esc(file(f[0]).replace(/\.\w+$/, '').replace(/_/g, ' '))}</a>, ${esc(f[3])}, ${f[4]}</li>`)
  .concat(VIDEOS.map(v => `<li><a href="${page(v[0])}">${esc(v[1])} (video)</a>, ${esc(v[3])}, ${v[4]}</li>`))
  .concat('<li>State and Union Territory boundaries: <a href="https://github.com/udit-001/india-maps-data">india-maps-data</a></li>').join('');

const T = readFileSync(new URL('scripts/home.template.html', root), 'utf8');
const hero = PHOTOS.padum, btn = p => `<li><button type="button" data-id="${p.id}"${p.n === 1 ? ' aria-pressed="true"' : ' aria-pressed="false"'}><b>${p.n}</b>${esc(p.name)}</button></li>`;
const parts = {
  HERO_SET: srcset(hero), HERO: img('padum', 'Empty road running straight towards the snow peaks of the Zanskar range near Padum, Ladakh', '100vw', 1920, 'fetchpriority="high"'),
  PANEL: panel(P[0]), STATE_BTNS: P.slice(0, 28).map(btn).join(''), UT_BTNS: P.slice(28).map(btn).join(''),
  LANDSCAPES: landscapes, FILM_LEAD: film(VIDEOS[0], 0), FILMS: VIDEOS.slice(1).map((v, i) => film(v, i + 1)).join('\n'),
  STILLS: [still('shinku', 'Shinku La, late snow', 'Zanskar, Ladakh'), still('dunes', 'Sam sand dunes', 'Jaisalmer, Rajasthan'), still('spiti', 'Spiti from the Langza road', 'Himachal Pradesh'), still('harsil', 'Harsil valley', 'Uttarakhand')].join('\n'),
  STATES: magazine(P.slice(0, 28)), UTS: magazine(P.slice(28)),
  END: img('zulukroad', 'Hairpin road at Zuluk, Sikkim, above a sea of cloud', '100vw', 1920),
  FOOT_STATES: P.map(p => `<li><a href="/states/#${p.id}">${esc(p.name)}</a></li>`).join(''),
  CREDITS: credits, YEAR: new Date().getFullYear(),
};
const html = T.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in parts)) throw new Error('Unknown part ' + k); return parts[k]; });
writeFileSync(new URL('index.html', root), html);
writeFileSync(new URL('assets/home-atlas.js', root), '/* SKM GROUP homepage: map panel content. Built by scripts/build-home.mjs, do not edit by hand. */\nwindow.SKM_ATLAS=' + JSON.stringify(Object.fromEntries(P.map(p => [p.id, panel(p)]))) + ';\n');
console.log('index.html', html.length, 'bytes');
