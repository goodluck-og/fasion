// Turn data/discovered-leads.json into ready-to-send outreach.
// Writes data/outreach.csv (open in Excel/Sheets) and data/whatsapp-only.csv.
// Run: node scripts/build-outreach.mjs
import { readFile, writeFile } from 'node:fs/promises';

// Node doesn't read .env.local on its own; pick up NEXT_PUBLIC_SITE_URL from it.
try {
  const text = await readFile(new URL('../.env.local', import.meta.url), 'utf8');
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* fall back to the real environment */ }

const NAME = process.env.OUTREACH_NAME || 'Goodluck';
// Replace with your real deployed URL before sending anything.
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://YOUR-SITE.vercel.app';

const { leads } = JSON.parse(await readFile(new URL('../data/discovered-leads.json', import.meta.url), 'utf8'));

const slugify = (s) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

// Places listings often carry SEO junk: "Brand_name_. Top Quality Store in
// Nigeria | Best Tailor". Keep the leading brand, drop the sales copy.
function cleanName(raw) {
  let s = String(raw).replace(/_+/g, ' ');
  s = s.split(/\s*[|·–—]\s*|\.\s+/)[0];
  s = s.replace(/\s+/g, ' ').replace(/[\s.,\-&]+$/, '').trim();
  if (s.length > 42) {
    const cut = s.slice(0, 42);
    s = cut.slice(0, cut.lastIndexOf(' ') > 12 ? cut.lastIndexOf(' ') : 42);
  }
  return s || String(raw).trim();
}

// Digits only, Nigeria country code, for a wa.me link.
function waLink(phone) {
  if (!phone) return '';
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('0')) d = `234${d.slice(1)}`;
  else if (!d.startsWith('234')) d = `234${d}`;
  return d.length >= 12 ? `https://wa.me/${d}` : '';
}

// A phrase that fits what this kind of business actually sells.
const ANGLE = {
  tailor: { work: 'your bespoke work', pain: 'fewer repeat fittings and remakes' },
  designer: { work: 'your designs', pain: 'fewer wrong-size returns' },
  boutique: { work: 'the pieces you carry', pain: 'fewer wrong-size returns' },
  retailer: { work: 'the pieces you sell', pain: 'fewer wrong-size returns' },
  brand: { work: 'your collection', pain: 'fewer wrong-size returns' },
  other: { work: 'your work', pain: 'fewer wrong-size returns' },
};

function messages(lead) {
  const a = ANGLE[lead.category] || ANGLE.other;
  const name = cleanName(lead.businessName);
  const demo = `${SITE}/b/${slugify(name)}`;
  const area = (lead.location || '').split(',').slice(-3, -2)[0]?.trim() || 'Lagos';

  const whatsapp =
    `Hi ${name} 👋 I'm ${NAME}. Over half of clothing returns happen because of size and fit, ` +
    `not the design — brands using 3D fit-preview tools report cutting returns by up to 40%. ` +
    `I built FitCheck so your customers can see how ${a.work} will fit them before they order, which means ${a.pain}. ` +
    `I made you a demo with your name on it: ${demo} — worth a look?`;

  const emailSubject = `${name} × FitCheck — stop losing sales to "wrong size"`;
  const emailBody =
    `Hi ${name} team,\n\n` +
    `I came across ${name} in ${area}. Quick one: most clothing returns — over half, by industry survey — ` +
    `come down to size and fit, not the design itself.\n\n` +
    `I built FitCheck: your customers enter their measurements and see how a piece fits their body in 3D before they buy. ` +
    `Brands using this kind of fit preview report cutting returns by up to 40%, which for you means ${a.pain}.\n\n` +
    `I put together a demo with your brand on it: ${demo}\n` +
    `It has a "Shop ${name}" button pointing straight to you.\n\n` +
    `Open to a 10-minute call this week?\n\n${NAME}`;

  const callScript =
    `OPEN: "Hi, is this ${name}? I'm ${NAME} — quick one, got 2 minutes?"\n` +
    `HOOK: "Over half of clothing returns happen because of size, not style."\n` +
    `VALUE: "I built FitCheck — your customers see how ${a.work} will fit them in 3D before ordering, so ${a.pain}."\n` +
    `PROOF: "I already made you a free demo with your brand on it, I can send the link on WhatsApp now."\n` +
    `OBJECTION (no time): "Totally fine — I'll WhatsApp the demo, 30 seconds to look at."\n` +
    `OBJECTION (we're bespoke): "Exactly why it fits — you still tailor to their measurements, this just removes the guesswork before they commit."\n` +
    `CLOSE: "Can I send it to this number?"`;

  return { demo, whatsapp, emailSubject, emailBody, callScript };
}

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const toCsv = (headers, rows) =>
  '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');

const HEADERS = [
  'Business', 'Category', 'Area', 'Phone', 'WhatsApp link', 'Website', 'Score',
  'Demo link', 'WhatsApp/Instagram message', 'Email subject', 'Email body', 'Call script', 'Status',
];

const rows = leads.map((l) => {
  const m = messages(l);
  return [
    l.businessName, l.category, l.location, l.phone, waLink(l.phone), l.website || 'NO WEBSITE', l.score,
    m.demo, m.whatsapp, m.emailSubject, m.emailBody, m.callScript, 'not contacted',
  ];
});

await writeFile(new URL('../data/outreach.csv', import.meta.url), toCsv(HEADERS, rows));

// Businesses with a phone but no website — your highest-value WhatsApp targets.
const waOnly = leads.filter((l) => l.phone && !l.website);
await writeFile(
  new URL('../data/whatsapp-only.csv', import.meta.url),
  toCsv(
    ['Business', 'Area', 'Phone', 'WhatsApp link', 'Message to send', 'Status'],
    waOnly.map((l) => [l.businessName, l.location, l.phone, waLink(l.phone), messages(l).whatsapp, 'not contacted'])
  )
);

// Compact slug -> brand lookup, statically imported by app/b/[slug]/page.js.
const brandMap = {};
for (const l of leads) {
  const s = slugify(cleanName(l.businessName));
  // Name + storefront only. Phone numbers stay in the local CSVs and are never
  // committed or shipped to the deployed site.
  if (s && !brandMap[s]) brandMap[s] = { name: cleanName(l.businessName), website: l.website || '' };
}
await writeFile(new URL('../data/brands.json', import.meta.url), JSON.stringify(brandMap, null, 0));

// One general advert message you can broadcast / post, not aimed at any one brand.
const advert =
  `Nigerian fashion brands: over half of clothing returns happen because of size and fit, not the design.\n\n` +
  `FitCheck lets your customers see how your clothes fit their body in 3D before they buy — so you keep the sale ` +
  `instead of paying to ship it back. Brands using fit-preview tools report up to 40% fewer returns.\n\n` +
  `See it working: ${SITE}\n\nWant it for your brand? Message me. — ${NAME}`;
await writeFile(new URL('../data/advert-message.txt', import.meta.url), advert);

console.log(`brands.json: ${Object.keys(brandMap).length} slugs`);
console.log(`outreach.csv: ${rows.length} leads`);
console.log(`whatsapp-only.csv: ${waOnly.length} leads (phone, no website)`);
console.log(`advert-message.txt written`);
console.log(`\nDemo links use ${SITE} — set NEXT_PUBLIC_SITE_URL and re-run once deployed.`);
