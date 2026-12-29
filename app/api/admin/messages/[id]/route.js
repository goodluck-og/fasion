import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../../lib/currentUser';
import { errorResponse } from '../../../../../lib/http';
import { connectDB } from '../../../../../lib/mongodb';
import { HttpError, checkOrigin, readJson } from '../../../../../lib/security';
import { APPROVAL_STATUSES, RESPONSE_STATUSES } from '../../../../../lib/acquisition';
import { serializeDoc } from '../../../../../lib/serialize';
import OutreachMessage from '../../../../../models/OutreachMessage';

export async function PATCH(request, { params }) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Message not found.');
    const body = await readJson(request);

    await connectDB();
    const message = await OutreachMessage.findOne({ _id: id, owner: user.id });
    if (!message) throw new HttpError(404, 'Message not found.');

    if (typeof body.subject === 'string') message.subject = body.subject.slice(0, 200);
    if (typeof body.body === 'string') message.body = body.body.slice(0, 8000);
    if (body.approvalStatus && APPROVAL_STATUSES.includes(body.approvalStatus)) {
      message.approvalStatus = body.approvalStatus;
      if (body.approvalStatus === 'sent' && !message.sentAt) message.sentAt = new Date();
    }
    if (body.responseStatus && RESPONSE_STATUSES.includes(body.responseStatus)) message.responseStatus = body.responseStatus;
    if (typeof body.followUpDate === 'string') message.followUpDate = body.followUpDate.slice(0, 10);
    await message.save();
    return NextResponse.json({ message: serializeDoc(message) });
  } catch (error) {
    return errorResponse(error, 'Unable to update the message.');
  }
}

export async function DELETE(request, { params }) {
  try {
    checkOrigin(request);
    const user = await requireAdmin();
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Message not found.');
    await connectDB();
    const message = await OutreachMessage.findOneAndDelete({ _id: id, owner: user.id });
    if (!message) throw new HttpError(404, 'Message not found.');
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error, 'Unable to delete the message.');
  }
}
