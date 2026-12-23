/* SKM GROUP — shared data for the Map, States and Trips pages.
   PLACES: id -> [name, capital, region, [must-visit places]]
   A place is a Wikipedia article title, or "Wikipedia title|Label to show". */
window.SKM = (() => {
const PLACES = {
 jk:['Jammu & Kashmir','Srinagar · Jammu','North',['Dal Lake','Gulmarg','Pahalgam','Sonamarg']],
 la:['Ladakh','Leh · Kargil','North',['Pangong Tso','Nubra Valley','Tso Moriri','Khardung La']],
 hp:['Himachal Pradesh','Shimla','North',['Spiti Valley','Key Monastery','Chandra Taal|Chandratal','Manali, Himachal Pradesh|Manali','Rohtang Pass','Kinnaur district|Kinnaur','Dharamshala']],
 pb:['Punjab','Chandigarh','North',['Golden Temple','Jallianwala Bagh','Attari–Wagah border ceremony|Wagah Border','Anandpur Sahib']],
 ch:['Chandigarh','Chandigarh','North',['Rock Garden of Chandigarh','Sukhna Lake','Capitol Complex, Chandigarh|Capitol Complex']],
 hr:['Haryana','Chandigarh','North',['Kurukshetra','Sultanpur National Park','Pinjore Gardens','Morni Hills']],
 dl:['Delhi','New Delhi','North',['Red Fort','Qutb Minar','India Gate','Humayun\'s Tomb','Lotus Temple']],
 ut:['Uttarakhand','Dehradun','North',['Kedarnath Temple','Valley of Flowers National Park','Rishikesh','Nainital','Jim Corbett National Park','Auli, India|Auli']],
 up:['Uttar Pradesh','Lucknow','North',['Taj Mahal','Varanasi','Fatehpur Sikri','Dudhwa National Park']],
 rj:['Rajasthan','Jaipur','West',['Jaisalmer Fort','Thar Desert','Hawa Mahal','Mehrangarh','City Palace, Udaipur|Udaipur City Palace','Pushkar']],
 gj:['Gujarat','Gandhinagar','West',['Rann of Kutch','Gir National Park','Statue of Unity','Somnath temple','Dwarkadhish Temple']],
 mh:['Maharashtra','Mumbai','West',['Ajanta Caves','Kailasa temple, Ellora|Ellora Caves','Gateway of India','Lonavala','Mahabaleshwar','Raigad Fort']],
 ga:['Goa','Panaji','West',['Palolem','Basilica of Bom Jesus','Dudhsagar Falls','Fort Aguada']],
 dn:['Dadra & Nagar Haveli and Daman & Diu','Daman','West',['Diu Fort','Diu, India|Diu','Silvassa','Daman, Daman and Diu|Daman']],
 dd:['Dadra & Nagar Haveli and Daman & Diu','Daman','West',['Diu Fort','Diu, India|Diu','Silvassa','Daman, Daman and Diu|Daman']],
 mp:['Madhya Pradesh','Bhopal','Central',['Khajuraho Group of Monuments|Khajuraho','Kanha Tiger Reserve','Sanchi','Pachmarhi','Bandhavgarh National Park']],
 ct:['Chhattisgarh','Raipur','Central',['Chitrakote Falls','Barnawapara Wildlife Sanctuary','Kanger Valley National Park','Bhoramdeo Temple']],
 br:['Bihar','Patna','East',['Mahabodhi Temple','Nalanda mahavihara|Nalanda','Rajgir','Vikramashila']],
 jh:['Jharkhand','Ranchi','East',['Hundru Falls','Betla National Park','Netarhat','Baidyanath Temple']],
 or:['Odisha','Bhubaneswar','East',['Konark Sun Temple','Chilika Lake','Jagannath Temple, Puri|Jagannath Temple','Simlipal National Park']],
 wb:['West Bengal','Kolkata','East',['Darjeeling','Sundarbans','Victoria Memorial (India)|Victoria Memorial','Darjeeling Himalayan Railway','Digha']],
 sk:['Sikkim','Gangtok','North-East',['Kangchenjunga','Gurudongmar Lake','Tsomgo Lake','Nathu La','Yumthang Valley','Rumtek Monastery']],
 as:['Assam','Dispur','North-East',['Kaziranga National Park','Majuli','Kamakhya Temple','Manas National Park']],
 ar:['Arunachal Pradesh','Itanagar','North-East',['Tawang Monastery','Sela Pass','Ziro','Namdapha National Park']],
 ml:['Meghalaya','Shillong','North-East',['Nohkalikai Falls','Living root bridge','Sohra|Cherrapunji','Dawki','Mawlynnong']],
 nl:['Nagaland','Kohima','North-East',['Dzükou Valley','Hornbill Festival','Kohima War Cemetery']],
 mn:['Manipur','Imphal','North-East',['Loktak Lake','Keibul Lamjao National Park','Kangla Fort']],
 mz:['Mizoram','Aizawl','North-East',['Vantawng Falls','Phawngpui','Reiek']],
 tr:['Tripura','Agartala','North-East',['Ujjayanta Palace','Neermahal','Unakoti']],
 ap:['Andhra Pradesh','Amaravati','South',['Tirumala Venkateswara Temple','Araku Valley','Borra Caves','Gandikota']],
 tg:['Telangana','Hyderabad','South',['Charminar','Golconda Fort','Ramappa Temple','Warangal Fort']],
 ka:['Karnataka','Bengaluru','South',['Hampi','Mysore Palace','Jog Falls','Kodagu district|Coorg','Gokarna, Karnataka|Gokarna']],
 kl:['Kerala','Thiruvananthapuram','South',['Munnar','Alappuzha','Athirappilly Falls','Varkala','Periyar Tiger Reserve','Fort Kochi']],
 tn:['Tamil Nadu','Chennai','South',['Kanyakumari|Kanniyakumari','Meenakshi Temple','Ooty','Group of Monuments at Mahabalipuram|Mahabalipuram','Rameswaram','Marina Beach']],
 py:['Puducherry','Puducherry','South',['Auroville','Promenade Beach','Sri Aurobindo Ashram']],
 an:['Andaman & Nicobar Islands','Sri Vijaya Puram','Islands',['Radhanagar Beach','Cellular Jail','Ross Island (Andaman and Nicobar Islands)|Ross Island','Barren Island (Andaman Islands)|Barren Island']],
 ld:['Lakshadweep','Kavaratti','Islands',['Agatti Island','Minicoy','Kavaratti']],
};
// our Kashmir-to-Kanniyakumari ride (same stops as the home page)
const RIDE = [['Sonamarg',34.30,75.29,'jk'],['Pangong Tso',33.76,78.67,'jk'],['Chandratal',32.48,77.62,'hp'],['Mustard Fields',30.68,76.08,'pb'],
 ['Thar Desert',26.90,70.90,'rj'],['Nanda Devi',30.37,79.97,'ut'],['Gurudongmar Lake',28.02,88.71,'sk'],['Tea Gardens',26.75,94.20,'as'],
 ['Nohkalikai Falls',25.27,91.69,'ml'],['Chitrakote Falls',19.21,81.70,'ct'],['Malshej Ghat',19.33,73.78,'mh'],['Cola Bay',15.05,73.95,'ga'],
 ['Jog Falls',14.23,74.81,'ka'],['Nilgiri Hills',11.35,76.80,'tn'],['Athirappilly Falls',10.29,76.57,'kl'],['Backwaters',9.50,76.34,'kl'],['Kanniyakumari',8.08,77.55,'tn']];

const MAP_URL = 'https://cdn.jsdelivr.net/npm/@svg-maps/india@2.0.0/index.js';   // CC BY 4.0
const map = import(MAP_URL).then(m => m.default).catch(() => null);
const merc = lat => Math.log(Math.tan(Math.PI/4 + lat*Math.PI/360));
const toMap = (lat, lon) => [(lon-68.18)*20.94, (merc(37.08)-merc(lat))*1201];   // fitted to the map's projection
const NS = 'http://www.w3.org/2000/svg';

const cache = {};
const wiki = t => cache[t] || (cache[t] = fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(t.replace(/ /g,'_')))
  .then(r => r.ok ? r.json() : null).catch(() => null));

/* draw the clickable India map into `box`; returns {svg, paths} */
async function drawMap(box, { onClick, tip, ride = true } = {}) {
  const M = await map;
  if (!M) { box.insertAdjacentHTML('beforeend','<p class="hint">The map could not load. Please refresh the page.</p>'); return null; }
  const svg = document.createElementNS(NS,'svg'); svg.setAttribute('viewBox', M.viewBox);
  svg.setAttribute('role','img'); svg.setAttribute('aria-label','Map of India by state');
  const rideSt = new Set(RIDE.map(r => r[3])), paths = {};
  M.locations.forEach(l => {
    const p = document.createElementNS(NS,'path'); p.setAttribute('d', l.path); p.setAttribute('class','st'); p.setAttribute('tabindex','0');
    const name = l.id === 'jk' ? 'Jammu & Kashmir and Ladakh' : (PLACES[l.id] || [l.name])[0]; p.setAttribute('aria-label', name);
    if (ride && rideSt.has(l.id)) p.classList.add('ride');
    if (onClick) { p.addEventListener('click', () => onClick(l.id, p)); p.addEventListener('keydown', e => { if (e.key==='Enter') onClick(l.id, p); }); }
    if (tip) {
      p.addEventListener('mousemove', e => { const r = box.getBoundingClientRect(); tip.style.display='block'; tip.textContent=name;
        tip.style.left=(e.clientX-r.left)+'px'; tip.style.top=(e.clientY-r.top)+'px'; });
      p.addEventListener('mouseleave', () => tip.style.display='none');
    }
    svg.appendChild(p); paths[l.id] = p;
  });
  box.prepend(svg);
  return { svg, paths, M };
}

/* draw a route (list of [label, lat, lon]) on a map svg; returns the group so it can be removed */
function drawRoute(svg, pts, { color = '#1a237e', dash = '7 6', labels = true } = {}) {
  const g = document.createElementNS(NS,'g');
  const line = document.createElementNS(NS,'polyline');
  line.setAttribute('points', pts.map(p => toMap(p[1], p[2]).join(',')).join(' '));
  line.setAttribute('fill','none'); line.setAttribute('stroke', color); line.setAttribute('stroke-width','3.5');
  line.setAttribute('stroke-dasharray', dash); line.setAttribute('stroke-linejoin','round'); g.appendChild(line);
  pts.forEach((p, i) => {
    const [x, y] = toMap(p[1], p[2]);
    const c = document.createElementNS(NS,'circle'); c.setAttribute('cx',x); c.setAttribute('cy',y); c.setAttribute('r', i===0||i===pts.length-1 ? 8 : 5.5);
    c.setAttribute('fill', i===0 ? '#138808' : i===pts.length-1 ? '#ff7a1a' : '#fff'); c.setAttribute('stroke','#1a237e'); c.setAttribute('stroke-width','2');
    const t = document.createElementNS(NS,'title'); t.textContent = p[0]; c.appendChild(t); g.appendChild(c);
  });
  svg.appendChild(g); return g;
}

/* the full list of places to ride in every state (assets/ride-places.js) — loaded once, only when needed */
let rideP = null;
const ride = () => rideP || (rideP = window.SKM_RIDE ? Promise.resolve(window.SKM_RIDE) : new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = '/assets/ride-places.js?v=20261223'; s.onload = () => ok(window.SKM_RIDE); s.onerror = () => { rideP = null; no(); };
  document.head.appendChild(s);
}));

/* show a state's capital and all its places to ride (with photos) in `el`.
   The map has one shape for Jammu & Kashmir and Ladakh, so `jk` on a map also shows Ladakh (opts.withLadakh). */
function showState(el, id, opts = {}) {
  const d = PLACES[id]; if (!d) return;
  const ids = id === 'jk' && opts.withLadakh ? ['jk', 'la'] : [id];
  const onRide = RIDE.filter(r => ids.includes(r[3])).map(r => r[0]);
  const title = ids.map(i => PLACES[i][0]).join(' & ');
  const cap = ids.map(i => PLACES[i][1]).join(' · ');
  el.innerHTML = `<div class="state"><h3>${title}</h3>
    <div class="capital">Capital: ${cap} · ${d[2]}${onRide.length ? ` · On our ride: ${onRide.join(', ')}` : ''}</div><div class="rp-box"><p class="hint">Loading places…</p></div></div>`;
  const box = el.querySelector('.rp-box');
  ride().then(() => { if (box.isConnected) SKM_RIDE_LIST(box, ids); }).catch(() => showWiki(box, ids));
}
/* fallback if the list cannot load: the short must-visit list with Wikipedia photos */
function showWiki(box, ids) {
  const list = ids.flatMap(i => PLACES[i][3]).map(x => { const [t, label] = x.split('|'); return { t, label: label || t }; });
  const uid = 'p' + Math.random().toString(36).slice(2,7);
  box.innerHTML = `<div class="places">${list.map((p, i) => `<a class="place" id="${uid}${i}" href="https://en.wikipedia.org/wiki/${encodeURIComponent(p.t.replace(/ /g,'_'))}" target="_blank" rel="noopener">
      <div class="ph"></div><b>${p.label}</b><span>Loading…</span></a>`).join('')}</div>`;
  list.forEach((p, i) => wiki(p.t).then(j => {
    const card = document.getElementById(uid+i); if (!card) return;
    const sp = card.querySelector('span');
    if (!j) { sp.textContent = 'Read more on Wikipedia'; return; }
    const th = j.thumbnail && j.thumbnail.source; if (th) card.querySelector('.ph').style.backgroundImage = `url("${th}")`;
    const ex = (j.extract || '').split(/(?<=\.)\s/)[0]; sp.textContent = ex.length > 150 ? ex.slice(0,147)+'…' : ex;
  }));
}

return { PLACES, RIDE, map, toMap, drawMap, drawRoute, showState, wiki, ride };
})();
document.addEventListener('DOMContentLoaded', () => { const y = document.getElementById('yr'); if (y) y.textContent = new Date().getFullYear(); });
