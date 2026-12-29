// Build a single Excel workbook of every WhatsApp-reachable lead.
// Columns: brand, number, WhatsApp link, message, their website, demo link.
// Run: node scripts/build-excel.mjs
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';

try {
  const text = await readFile(new URL('../.env.local', import.meta.url), 'utf8');
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* use the real environment */ }

const NAME = process.env.OUTREACH_NAME || 'Goodluck';
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://YOUR-SITE.vercel.app';

const { leads } = JSON.parse(await readFile(new URL('../data/discovered-leads.json', import.meta.url), 'utf8'));

// Emails published by the businesses on their own sites (scripts/find-emails.mjs).
let emailByName = new Map();
try {
  const found = JSON.parse(await readFile(new URL('../data/emails-found.json', import.meta.url), 'utf8'));
  emailByName = new Map(found.leads.map((l) => [l.businessName, l.emails]));
} catch { /* run find-emails.mjs first to populate */ }

const slugify = (s) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function cleanName(raw) {
  let s = String(raw).replace(/_+/g, ' ');
  s = s.split(/\s*[|·–—]\s*|\.\s+/)[0];
  s = s.replace(/\s+/g, ' ').replace(/[\s.,\-&:"]+$/, '').trim();
  if (s.length > 42) {
    const cut = s.slice(0, 42);
    s = cut.slice(0, cut.lastIndexOf(' ') > 12 ? cut.lastIndexOf(' ') : 42);
  }
  return s || String(raw).trim();
}

function waLink(phone) {
  if (!phone) return '';
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('0')) d = `234${d.slice(1)}`;
  else if (!d.startsWith('234')) d = `234${d}`;
  return d.length >= 12 ? `https://wa.me/${d}` : '';
}

const ANGLE = {
  tailor: 'your bespoke work',
  designer: 'your designs',
  boutique: 'the pieces you carry',
  retailer: 'the pieces you sell',
  brand: 'your collection',
  other: 'your work',
};

// Only leads we can actually reach on WhatsApp.
const reachable = leads.filter((l) => waLink(l.phone));

const wb = new ExcelJS.Workbook();
wb.creator = 'FitCheck';
const ws = wb.addWorksheet('WhatsApp outreach', { views: [{ state: 'frozen', ySplit: 1 }] });

ws.columns = [
  { header: '#', key: 'n', width: 5 },
  { header: 'Brand name', key: 'brand', width: 34 },
  { header: 'Phone', key: 'phone', width: 16 },
  { header: 'WhatsApp link', key: 'wa', width: 30 },
  { header: 'Message to send', key: 'msg', width: 90 },
  { header: 'Their website', key: 'site', width: 30 },
  { header: 'Their demo link', key: 'demo', width: 46 },
  { header: 'Area', key: 'area', width: 30 },
  { header: 'Status', key: 'status', width: 14 },
];

reachable.forEach((l, i) => {
  const brand = cleanName(l.businessName);
  const demo = `${SITE}/b/${slugify(brand)}`;
  const angle = ANGLE[l.category] || ANGLE.other;
  const msg =
    `Hi ${brand} 👋 I'm ${NAME}. Over half of clothing returns happen because of size and fit, not the design — ` +
    `brands using 3D fit-preview tools report cutting returns by up to 40%. I built FitCheck so your customers can ` +
    `see how ${angle} will fit them before they order, which means fewer wrong-size returns. ` +
    `I made you a demo with your name on it: ${demo} — worth a look?`;

  const row = ws.addRow({
    n: i + 1,
    brand,
    phone: l.phone,
    wa: l.phone ? { text: waLink(l.phone), hyperlink: waLink(l.phone) } : '',
    msg,
    site: l.website ? { text: l.website, hyperlink: l.website } : 'no website',
    demo: { text: demo, hyperlink: demo },
    area: l.location,
    status: 'not contacted',
  });
  row.getCell('msg').alignment = { wrapText: true, vertical: 'top' };
  row.getCell('area').alignment = { wrapText: true, vertical: 'top' };
  for (const k of ['wa', 'demo']) row.getCell(k).font = { color: { argb: 'FF0563C1' }, underline: true };
  if (l.website) row.getCell('site').font = { color: { argb: 'FF0563C1' }, underline: true };
  else row.getCell('site').font = { color: { argb: 'FF2E7D32' }, bold: true };
});

const header = ws.getRow(1);
header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A1A1A' } };
header.alignment = { vertical: 'middle' };
header.height = 22;
ws.autoFilter = { from: 'A1', to: 'I1' };

// Second sheet: the businesses that publish a contact address on their own site.
const es = wb.addWorksheet('Email outreach', { views: [{ state: 'frozen', ySplit: 1 }] });
es.columns = [
  { header: '#', key: 'n', width: 5 },
  { header: 'Brand name', key: 'brand', width: 34 },
  { header: 'Email', key: 'email', width: 34 },
  { header: 'Subject', key: 'subject', width: 52 },
  { header: 'Email body', key: 'body', width: 100 },
  { header: 'Their demo link', key: 'demo', width: 46 },
  { header: 'Found on', key: 'src', width: 36 },
  { header: 'Status', key: 'status', width: 14 },
];

let en = 0;
for (const l of leads) {
  const emails = emailByName.get(l.businessName);
  if (!emails || !emails.length) continue;
  en += 1;
  const brand = cleanName(l.businessName);
  const demo = `${SITE}/b/${slugify(brand)}`;
  const angle = ANGLE[l.category] || ANGLE.other;
  const area = (l.location || '').split(',').slice(-3, -2)[0]?.trim() || 'Lagos';
  const body =
    `Hi ${brand} team,\n\n` +
    `I came across ${brand} in ${area}. Most clothing returns — over half, by industry survey — come down to ` +
    `size and fit rather than the design itself.\n\n` +
    `I built FitCheck: your customers enter their measurements and see how a piece fits their body in 3D before ` +
    `they buy. Brands using this kind of fit preview report cutting returns by up to 40%, which for you means ` +
    `fewer wrong-size returns.\n\n` +
    `I put together a demo with your brand on it: ${demo}\n` +
    `It has a "Shop ${brand}" button pointing straight to you.\n\n` +
    `Open to a 10-minute call this week?\n\n${NAME}`;

  const row = es.addRow({
    n: en,
    brand,
    email: emails.join(', '),
    subject: `${brand} × FitCheck — stop losing sales to "wrong size"`,
    body,
    demo: { text: demo, hyperlink: demo },
    src: l.website,
    status: 'not contacted',
  });
  row.getCell('body').alignment = { wrapText: true, vertical: 'top' };
  row.getCell('demo').font = { color: { argb: 'FF0563C1' }, underline: true };
}
const eh = es.getRow(1);
eh.font = { bold: true, color: { argb: 'FFFFFFFF' } };
eh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A1A1A' } };
eh.height = 22;
es.autoFilter = { from: 'A1', to: 'H1' };

const out = new URL('../data/fitcheck-whatsapp-outreach.xlsx', import.meta.url);
await wb.xlsx.writeFile(out);

const noSite = reachable.filter((l) => !l.website).length;
console.log(`Wrote ${reachable.length} WhatsApp-reachable leads (${noSite} with no website).`);
console.log(`Email sheet: ${en} businesses with a published address.`);
console.log(out.pathname);
