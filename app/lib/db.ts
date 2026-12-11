import mongoose from "mongoose";

function getMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    // Checked lazily so `next build` (and CI without `.env`) can collect route
    // metadata; at runtime the Worker env must provide this secret.
    throw new Error("Please define MONGODB_URI in .env");
  }
  return uri;
}

let cached = global._mongoose;

if (!cached) {
  cached = global._mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    };
    cached.promise = mongoose
      .connect(getMongoUri(), opts)
      .then((m) => m.connection || m)
      .catch((err) => {
        // Allow a later request to retry instead of caching a rejected promise
        cached.promise = null;
        throw err;
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
