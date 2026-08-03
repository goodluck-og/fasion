import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('Please define MONGODB_URI in .env.local');
}

const globalWithMongoose = global;

const cached = globalWithMongoose.mongoose || { connection: null, promise: null };

export async function connectToDatabase() {
  if (cached.connection) return cached.connection;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, { bufferCommands: false });
  }

  cached.connection = await cached.promise;
  globalWithMongoose.mongoose = cached;
  return cached.connection;
}