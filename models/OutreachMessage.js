import mongoose from 'mongoose';
import { CHANNELS, APPROVAL_STATUSES, RESPONSE_STATUSES } from '../lib/acquisition.js';

const messageSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
    channel: { type: String, enum: CHANNELS, required: true },
    subject: { type: String, maxlength: 200, default: '' },
    body: { type: String, maxlength: 8000, default: '' },
    model: { type: String, default: '' }, // which AI model drafted it
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: 'draft' },
    responseStatus: { type: String, enum: RESPONSE_STATUSES, default: 'none' },
    sentAt: { type: Date, default: null },
    followUpDate: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.models.OutreachMessage || mongoose.model('OutreachMessage', messageSchema);
