import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../../../lib/currentUser';
import { errorResponse } from '../../../../../../lib/http';
import { connectDB } from '../../../../../../lib/mongodb';
import { HttpError, checkOrigin } from '../../../../../../lib/security';
import { buildResearchMessages, scoreLead } from '../../../../../../lib/acquisition';
import { chat } from '../../../../../../lib/openrouter';
import { serializeDoc } from '../../../../../../lib/serialize';
import Lead from '../../../../../../models/Lead';

export async function POST(request, { params }) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Lead not found.');
    await connectDB();
    const lead = await Lead.findOne({ _id: id, owner: user.id });
    if (!lead) throw new HttpError(404, 'Lead not found.');

    const { text, model } = await chat(buildResearchMessages(lead), { maxTokens: 600 });
    lead.research = text.slice(0, 8000);
    if (lead.status === 'new') lead.status = 'researching';
    lead.score = scoreLead(lead);
    await lead.save();
    return NextResponse.json({ lead: serializeDoc(lead), model });
  } catch (error) {
    return errorResponse(error, 'Unable to research this lead.');
  }
}
