// Load the starter leads in data/seed-leads.json into MongoDB, owned by the
// first admin (ADMIN_EMAILS). Run once you have set MONGODB_URI in .env.local:
//   node scripts/seed-leads.mjs
// Re-running is safe: it skips any lead whose business name already exists.
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { sanitizeLead, scoreLead } from '../lib/acquisition.js';

// Minimal .env.local loader (Node doesn't read it automatically).
async function loadEnv() {
  try {
    const text = await readFile(new URL('../.env.local', import.meta.url), 'utf8');
    for (const line of text.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch {
    /* no .env.local — rely on the real environment */
  }
}

await loadEnv();

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set. Add it to .env.local, then re-run.');
  process.exit(1);
}

const adminEmail = (process.env.ADMIN_EMAILS || '').split(',')[0].trim().toLowerCase();
if (!adminEmail) {
  console.error('ADMIN_EMAILS is not set. Add your admin email to .env.local, then re-run.');
  process.exit(1);
}

await mongoose.connect(uri);
const { default: User } = await import('../models/User.js');
const { default: Lead } = await import('../models/Lead.js');

const user = await User.findOne({ email: adminEmail });
if (!user) {
  console.error(`No account found for ${adminEmail}. Sign up with that email in the app first, then re-run.`);
  await mongoose.disconnect();
  process.exit(1);
}

const { leads } = JSON.parse(await readFile(new URL('../data/seed-leads.json', import.meta.url), 'utf8'));
const existing = new Set((await Lead.find({ owner: user._id }).select('businessName').lean()).map((l) => l.businessName.toLowerCase()));

let added = 0;
let skipped = 0;
for (const row of leads) {
  let clean;
  try {
    clean = sanitizeLead(row);
  } catch {
    skipped += 1;
    continue;
  }
  if (existing.has(clean.businessName.toLowerCase())) { skipped += 1; continue; }
  await Lead.create({ ...clean, owner: user._id, score: scoreLead(clean), source: 'seed' });
  added += 1;
}

console.log(`Seeded ${added} leads for ${adminEmail} (${skipped} skipped).`);
await mongoose.disconnect();
