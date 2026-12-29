import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../../../lib/currentUser';
import { errorResponse } from '../../../../../../lib/http';
import { connectDB } from '../../../../../../lib/mongodb';
import { HttpError, checkOrigin, readJson } from '../../../../../../lib/security';
import { buildMessageMessages, splitEmail, CHANNELS } from '../../../../../../lib/acquisition';
import { chat } from '../../../../../../lib/openrouter';
import { serializeDoc } from '../../../../../../lib/serialize';
import Lead from '../../../../../../models/Lead';
import OutreachMessage from '../../../../../../models/OutreachMessage';

export async function GET(request, { params }) {
  try {
    const user = await requireAdmin();
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Lead not found.');
    await connectDB();
    const messages = await OutreachMessage.find({ owner: user.id, lead: id }).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ messages: messages.map(serializeDoc) });
  } catch (error) {
    return errorResponse(error, 'Unable to load messages.');
  }
}

export async function POST(request, { params }) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Lead not found.');
    const { channel } = await readJson(request);
    if (!CHANNELS.includes(channel)) throw new HttpError(400, 'Pick a valid channel.');

    await connectDB();
    const lead = await Lead.findOne({ _id: id, owner: user.id });
    if (!lead) throw new HttpError(404, 'Lead not found.');

    const { text, model } = await chat(buildMessageMessages(lead, channel, lead.research), { maxTokens: 700 });
    const { subject, body } = channel === 'email' ? splitEmail(text) : { subject: '', body: text };

    const message = await OutreachMessage.create({
      owner: user.id,
      lead: lead.id,
      channel,
      subject,
      body: body.slice(0, 8000),
      model,
    });
    return NextResponse.json({ message: serializeDoc(message) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'Unable to draft the message.');
  }
}
