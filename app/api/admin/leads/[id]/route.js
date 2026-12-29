import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../../lib/currentUser';
import { errorResponse } from '../../../../../lib/http';
import { connectDB } from '../../../../../lib/mongodb';
import { HttpError, checkOrigin, readJson } from '../../../../../lib/security';
import { sanitizeLead, scoreLead } from '../../../../../lib/acquisition';
import { serializeDoc } from '../../../../../lib/serialize';
import Lead from '../../../../../models/Lead';
import OutreachMessage from '../../../../../models/OutreachMessage';

async function ownedLead(userId, id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Lead not found.');
  await connectDB();
  const lead = await Lead.findOne({ _id: id, owner: userId });
  if (!lead) throw new HttpError(404, 'Lead not found.');
  return lead;
}

export async function PATCH(request, { params }) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();
    const { id } = await params;
    const lead = await ownedLead(user.id, id);
    const clean = sanitizeLead({ ...lead.toObject(), ...(await readJson(request)) });
    Object.assign(lead, clean);
    lead.score = scoreLead(lead);
    await lead.save();
    return NextResponse.json({ lead: serializeDoc(lead) });
  } catch (error) {
    return errorResponse(error, 'Unable to update the lead.');
  }
}

export async function DELETE(request, { params }) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();
    const { id } = await params;
    const lead = await ownedLead(user.id, id);
    await OutreachMessage.deleteMany({ owner: user.id, lead: lead.id });
    await lead.deleteOne();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error, 'Unable to delete the lead.');
  }
}
