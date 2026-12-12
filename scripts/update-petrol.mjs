// SKM GROUP — fetch today's state-wise petrol prices and save them to data/petrol.json.
// Runs every morning from .github/workflows/petrol-prices.yml (Node 20+, no packages needed).
// If the source can't be read or looks wrong, the old file is kept unchanged.
import { readFile, writeFile } from 'node:fs/promises';

const SOURCE = 'https://www.goodreturns.in/petrol-price.html';
const FILE = new URL('../data/petrol.json', import.meta.url);

// source state name -> map id used on the site (see assets/places.js)
const IDS = {
  'andaman & nicobar': 'an', 'andhra pradesh': 'ap', 'arunachal pradesh': 'ar', 'assam': 'as', 'bihar': 'br',
  'chandigarh': 'ch', 'chhatisgarh': 'ct', 'chhattisgarh': 'ct', 'dadra and nagar haveli and daman and diu': 'dn',
  'delhi': 'dl', 'goa': 'ga', 'gujarat': 'gj', 'haryana': 'hr', 'himachal pradesh': 'hp', 'jammu & kashmir': 'jk',
  'jammu and kashmir': 'jk', 'jharkhand': 'jh', 'karnataka': 'ka', 'kerala': 'kl', 'ladakh': 'la', 'lakshadweep': 'ld',
  'madhya pradesh': 'mp', 'maharashtra': 'mh', 'manipur': 'mn', 'meghalaya': 'ml', 'mizoram': 'mz', 'nagaland': 'nl',
  'odisha': 'or', 'pondicherry': 'py', 'puducherry': 'py', 'punjab': 'pb', 'rajasthan': 'rj', 'sikkim': 'sk',
  'tamil nadu': 'tn', 'telangana': 'tg', 'tripura': 'tr', 'uttar pradesh': 'up', 'uttarakhand': 'ut', 'west bengal': 'wb',
};

const decode = s => s.replace(/<[^>]*>/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/\s+/g, ' ').trim();
const num = s => { const m = decode(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : NaN; };

export function parse(html) {
  const start = html.search(/<th[^>]*>\s*State\s*<\/th>/i);
  if (start < 0) throw new Error('state table not found');
  const body = html.slice(start, html.indexOf('</table>', start));
  const states = [];
  for (const [row] of body.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(c => c[1]);
    if (cells.length < 2) continue;
    const name = decode(cells[0]), price = num(cells[1]);
    let change = cells[2] ? num(cells[2]) : 0;
    if (/down|minus|negative|red/i.test(cells[2] || '') && change > 0) change = -change;
    if (!name || !/^[A-Za-z][A-Za-z .&()-]{1,60}$/.test(name) || !(price > 50 && price < 250)) continue;   // plain state names only: never save HTML or script from the source page
    states.push({ name, id: IDS[name.toLowerCase()] || '', price: +price.toFixed(2), change: isNaN(change) ? 0 : +change.toFixed(2) });
  }
  if (states.length < 30) throw new Error(`only ${states.length} states parsed`);
  return states;
}

async function main() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()); // YYYY-MM-DD in IST
  let old = null;
  try { old = JSON.parse(await readFile(FILE, 'utf8')); } catch {}
  let states;
  try {
    const res = await fetch(SOURCE, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; SKM-GROUP-price-bot; +https://www.skmgroup.dpdns.org)', 'accept-language': 'en-IN,en' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    states = parse(await res.text());
  } catch (e) {
    console.error('Could not update petrol prices, keeping the old file:', e.message);
    return;
  }
  const same = old && JSON.stringify(old.states.map(s => [s.name, s.price])) === JSON.stringify(states.map(s => [s.name, s.price]));
  const out = {
    checked: today,
    updated: same ? old.updated : today,
    source: 'goodreturns.in',
    source_url: SOURCE,
    states,
  };
  const json = JSON.stringify({ ...out, states: [] }, null, 1).replace('"states": []',
    '"states": [\n' + states.map(s => '  ' + JSON.stringify(s)).join(',\n') + '\n ]');
  await writeFile(FILE, json + '\n');
  console.log(`${states.length} states saved. Prices ${same ? 'unchanged' : 'changed'} (checked ${today}).`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
