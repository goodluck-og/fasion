// Pull real menswear businesses from Google Places, dedupe them, and write
// data/discovered-leads.json. Run: node scripts/discover-leads.mjs
// Costs a few Places API calls against your Google account (~$1 for a full run).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { searchPlaces } from '../lib/places.js';
import { sanitizeLead, scoreLead } from '../lib/acquisition.js';

async function loadEnv() {
  try {
    const text = await readFile(new URL('../.env.local', import.meta.url), 'utf8');
    for (const line of text.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* fall back to the real environment */ }
}
await loadEnv();

// Each query is one Places text search (max 20 results). Spread across the
// terms a Nigerian menswear business would actually be listed under.
const QUERIES = [
  ['menswear store Lagos Nigeria', 'retailer'],
  ['mens fashion designer Lagos Nigeria', 'designer'],
  ['bespoke tailor Lagos Nigeria', 'tailor'],
  ['agbada tailor Lagos Nigeria', 'tailor'],
  ['kaftan tailor Lagos Nigeria', 'tailor'],
  ['men suit tailor Lagos Nigeria', 'tailor'],
  ['menswear boutique Lekki Lagos', 'boutique'],
  ['mens clothing store Ikeja Lagos', 'retailer'],
  ['fashion designer Surulere Lagos men', 'designer'],
  ['tailor Yaba Lagos men', 'tailor'],
  ['menswear Victoria Island Lagos', 'boutique'],
  ['mens native wear Lagos', 'brand'],
  ['traditional menswear Lagos Nigeria', 'brand'],
  ['mens clothing Ajah Lagos', 'retailer'],
  ['tailor Festac Lagos', 'tailor'],
  ['mens fashion Gbagada Lagos', 'designer'],
  ['bespoke suits Lagos Nigeria', 'tailor'],
  ['menswear Ikorodu Lagos', 'retailer'],
  ['mens fashion store Abuja Nigeria', 'retailer'],
  ['bespoke tailor Abuja Nigeria', 'tailor'],
  ['menswear designer Abuja Nigeria', 'designer'],
  ['mens clothing Port Harcourt Nigeria', 'retailer'],
  ['tailor Port Harcourt Nigeria men', 'tailor'],
  ['menswear Ibadan Nigeria', 'retailer'],
  ['fashion designer Ibadan men', 'designer'],
  ['mens boutique Benin City Nigeria', 'boutique'],
  ['tailor Enugu Nigeria men', 'tailor'],
  ['menswear Kano Nigeria', 'retailer'],
  ['mens fashion Abeokuta Nigeria', 'designer'],
  ['luxury menswear Nigeria', 'brand'],
];

const seen = new Map(); // key -> lead
let calls = 0;
let failures = 0;

for (const [query, category] of QUERIES) {
  try {
    const results = await searchPlaces(query, { max: 20 });
    calls += 1;
    for (const r of results) {
      if (!r.businessName) continue;
      const key = `${r.businessName.toLowerCase().trim()}|${(r.location || '').slice(0, 24).toLowerCase()}`;
      if (seen.has(key)) continue;
      try {
        seen.set(key, sanitizeLead({ ...r, category, notes: `Found via Places search: "${query}".` }));
      } catch { /* skip rows that fail validation */ }
    }
    process.stdout.write(`. ${seen.size}\n`);
  } catch (error) {
    failures += 1;
    console.error(`FAILED "${query}": ${error.message}`);
  }
}

const leads = [...seen.values()]
  .map((l) => ({ ...l, score: scoreLead(l) }))
  .sort((a, b) => b.score - a.score);

await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(
  new URL('../data/discovered-leads.json', import.meta.url),
  JSON.stringify({ generatedAt: new Date().toISOString(), queries: calls, leads }, null, 2)
);

const withPhone = leads.filter((l) => l.phone).length;
const noWebsite = leads.filter((l) => !l.website).length;
console.log(`\n${leads.length} unique leads from ${calls} searches (${failures} failed).`);
console.log(`${withPhone} have a phone, ${noWebsite} have no website.`);
