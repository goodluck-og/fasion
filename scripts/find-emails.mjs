// Read the contact address a business publishes on its own website.
// Only fetches pages meant for public contact (home, /contact, /about).
// Run: node scripts/find-emails.mjs
import { readFile, writeFile } from 'node:fs/promises';

const { leads } = JSON.parse(await readFile(new URL('../data/discovered-leads.json', import.meta.url), 'utf8'));
const withSite = leads.filter((l) => l.website);

const PATHS = ['', '/contact', '/contact-us', '/about'];
const CONCURRENCY = 6;
const TIMEOUT_MS = 12_000;

// Addresses that are never a business contact: asset filenames, platform
// boilerplate, tracking and placeholder domains.
const JUNK = /(\.(png|jpe?g|gif|svg|webp|css|js|woff2?)$)|(^(noreply|no-reply|donotreply|info@example|you@|email@|name@|user@))|(@(example|sentry|wixpress|godaddy|domain|yourdomain|email|test)\.)|(@2x)|(\.wixpress\.com$)|(@sentry)|(@(wa\.link|wa\.me|whatsapp|bit\.ly|linktr\.ee|shopify|squarespace|wordpress|mailchimp|sentry)\.?)/i;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

function normaliseUrl(site, path) {
  try {
    const u = new URL(site.startsWith('http') ? site : `https://${site}`);
    return new URL(path || '/', u.origin).toString();
  } catch {
    return null;
  }
}

async function fetchText(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      // Generic client name; no personal details are sent to third-party sites.
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FitCheckBot/1.0)' },
    });
    if (!res.ok) return '';
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('text/html')) return '';
    return (await res.text()).slice(0, 400_000);
  } catch {
    return '';
  } finally {
    clearTimeout(t);
  }
}

function extractEmails(html, siteHost) {
  const found = new Set();
  // mailto: links are the most reliable signal.
  for (const m of html.matchAll(/mailto:([^"'?>\s]+)/gi)) found.add(decodeURIComponent(m[1]));
  for (const m of html.matchAll(EMAIL_RE)) found.add(m[0]);

  const clean = [...found]
    .map((e) => e.trim().toLowerCase().replace(/^[\\"'<(]+/, '').replace(/[\\"'>.,;:)\]]+$/, ''))
    .filter((e) => e.includes('@') && !JUNK.test(e) && e.length < 60);

  // Prefer an address on the business's own domain.
  const onDomain = clean.filter((e) => siteHost && e.endsWith(`@${siteHost.replace(/^www\./, '')}`));
  const ordered = [...new Set([...onDomain, ...clean])];
  return ordered.slice(0, 3);
}

async function findForLead(lead) {
  let host = '';
  try { host = new URL(lead.website.startsWith('http') ? lead.website : `https://${lead.website}`).hostname; } catch {}
  for (const path of PATHS) {
    const url = normaliseUrl(lead.website, path);
    if (!url) break;
    const html = await fetchText(url);
    if (!html) continue;
    const emails = extractEmails(html, host);
    if (emails.length) return { ...lead, emails, emailSource: url };
  }
  return { ...lead, emails: [], emailSource: '' };
}

const results = [];
let done = 0;
const queue = [...withSite];

async function worker() {
  while (queue.length) {
    const lead = queue.shift();
    results.push(await findForLead(lead));
    done += 1;
    if (done % 20 === 0) process.stdout.write(`${done}/${withSite.length} checked\n`);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const hits = results.filter((r) => r.emails.length);
await writeFile(
  new URL('../data/emails-found.json', import.meta.url),
  JSON.stringify({ generatedAt: new Date().toISOString(), leads: hits }, null, 2)
);

console.log(`\nChecked ${withSite.length} sites. Found a published email for ${hits.length}.`);
