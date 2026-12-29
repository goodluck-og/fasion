import mongoose from "mongoose";
import { HttpError } from "./security.js";

const MONGODB_URI = process.env.MONGODB_URI;

let cached = global._mongoose;

if (!cached) {
  cached = global._mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is not set. Add it in .env.local (locally) or in Vercel Project Settings -> Environment Variables.");
    throw new HttpError(503, "Accounts are not available yet. You can still use Fit check without one.");
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, { bufferCommands: false })
      .then((m) => m)
      .catch((err) => {
        // Don't leave a permanently-rejected promise cached — otherwise every
        // future request reuses this same failure forever, even after the
        // underlying issue (e.g. Atlas IP whitelist) is fixed.
        cached.promise = null;
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}
