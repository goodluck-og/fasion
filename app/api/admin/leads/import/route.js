import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../../lib/currentUser';
import { errorResponse } from '../../../../../lib/http';
import { connectDB } from '../../../../../lib/mongodb';
import { HttpError, checkOrigin } from '../../../../../lib/security';
import { sanitizeLead, scoreLead } from '../../../../../lib/acquisition';
import { serializeDoc } from '../../../../../lib/serialize';
import Lead from '../../../../../models/Lead';

const MAX_IMPORT = 200;
const MAX_BYTES = 500_000;

// Bulk import. Accepts { leads: [...] } (JSON). Skips rows without a business name.
export async function POST(request) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();

    const text = await request.text();
    if (text.length > MAX_BYTES) throw new HttpError(400, 'That import is too large. Split it into smaller batches.');
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new HttpError(400, 'Import must be JSON like { "leads": [ ... ] }.');
    }
    const rows = Array.isArray(parsed) ? parsed : parsed?.leads;
    if (!Array.isArray(rows)) throw new HttpError(400, 'Import must contain a "leads" array.');
    if (rows.length > MAX_IMPORT) throw new HttpError(400, `Import at most ${MAX_IMPORT} leads at a time.`);

    await connectDB();
    const existing = new Set(
      (await Lead.find({ owner: user.id }).select('businessName').lean()).map((l) => l.businessName.toLowerCase())
    );

    const docs = [];
    let skipped = 0;
    for (const row of rows) {
      let clean;
      try {
        clean = sanitizeLead(row);
      } catch {
        skipped += 1;
        continue;
      }
      if (existing.has(clean.businessName.toLowerCase())) {
        skipped += 1;
        continue;
      }
      existing.add(clean.businessName.toLowerCase());
      docs.push({ ...clean, owner: user.id, score: scoreLead(clean) });
    }

    const created = docs.length ? await Lead.insertMany(docs) : [];
    return NextResponse.json({ added: created.length, skipped, leads: created.map(serializeDoc) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'Unable to import leads.');
  }
}
