import mongoose from 'mongoose';
import { LEAD_CATEGORIES, LEAD_STATUSES } from '../lib/acquisition.js';

const leadSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    businessName: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: LEAD_CATEGORIES, default: 'other' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    website: { type: String, trim: true, maxlength: 300, default: '' },
    email: { type: String, trim: true, maxlength: 254, default: '' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    instagram: { type: String, trim: true, maxlength: 120, default: '' },
    whatsapp: { type: String, trim: true, maxlength: 40, default: '' },
    notes: { type: String, maxlength: 4000, default: '' },
    source: { type: String, trim: true, maxlength: 120, default: '' },
    research: { type: String, maxlength: 8000, default: '' },
    score: { type: Number, min: 0, max: 100, default: 0 },
    status: { type: String, enum: LEAD_STATUSES, default: 'new' },
    followUpDate: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.models.Lead || mongoose.model('Lead', leadSchema);
