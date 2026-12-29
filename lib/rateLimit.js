import mongoose from 'mongoose';
import { connectDB } from './mongodb';
import { createLimiter } from './limiter';
import { HttpError } from './security';

// Counts live in MongoDB so every serverless instance shares them.
const schema = new mongoose.Schema({
  _id: String,
  count: Number,
  expires: { type: Date, expires: 0 }, // TTL index removes finished windows
});
const Attempt = mongoose.models.Attempt || mongoose.model('Attempt', schema);

const store = {
  async increment(key, windowMs) {
    await connectDB();
    const now = new Date();
    // Atomic: start a new window if the old one has ended, otherwise add one.
    const fresh = { $lte: [{ $ifNull: ['$expires', now] }, now] };
    const doc = await Attempt.findOneAndUpdate(
      { _id: key },
      [{
        $set: {
          count: { $cond: [fresh, 1, { $add: ['$count', 1] }] },
          expires: { $cond: [fresh, new Date(now.getTime() + windowMs), '$expires'] },
        },
      }],
      { upsert: true, returnDocument: 'after', updatePipeline: true },
    );
    return doc.count;
  },
};

const allow = createLimiter(store, { max: 10, windowMs: 15 * 60 * 1000 });

export async function limitAuth(request, email) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const results = await Promise.all([allow(`ip:${ip}`), allow(`email:${email.slice(0, 200)}`)]);
  if (results.includes(false)) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
}
