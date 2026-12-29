import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../lib/currentUser';
import { errorResponse } from '../../../../lib/http';
import { connectDB } from '../../../../lib/mongodb';
import { checkOrigin, readJson } from '../../../../lib/security';
import { sanitizeLead, scoreLead } from '../../../../lib/acquisition';
import { serializeDoc } from '../../../../lib/serialize';
import Lead from '../../../../models/Lead';

export async function GET() {
  try {
    const user = await requireAdmin();
    await connectDB();
    const leads = await Lead.find({ owner: user.id }).sort({ updatedAt: -1 }).lean();
    return NextResponse.json({ leads: leads.map(serializeDoc) });
  } catch (error) {
    return errorResponse(error, 'Unable to load leads.');
  }
}

export async function POST(request) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();
    const clean = sanitizeLead(await readJson(request));
    await connectDB();
    const lead = await Lead.create({ ...clean, owner: user.id, score: scoreLead(clean) });
    return NextResponse.json({ lead: serializeDoc(lead) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'Unable to save lead.');
  }
}
