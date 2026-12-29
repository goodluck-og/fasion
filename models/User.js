import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true, maxlength: 60 },
    height: { type: Number, required: true, min: 100, max: 240 },
    chest: { type: Number, required: true, min: 40, max: 200 },
    waist: { type: Number, required: true, min: 35, max: 200 },
    hip: { type: Number, required: true, min: 40, max: 220 },
    shoulder: { type: Number, required: true, min: 20, max: 90 },
    // EDIT HERE: add more profile fields (e.g. inseam, neck) by appending them here
    // and in the PROFILE_FIELDS array inside app/api/profiles/route.js
    bust: { type: Number, min: 50, max: 200 }, // female profiles only
    gender: { type: String, enum: ['male', 'female'], default: 'male' },
    modelVariant: { type: String, default: 'base' },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'seller', 'admin'], default: 'customer' },
    profiles: { type: [profileSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model('User', userSchema);