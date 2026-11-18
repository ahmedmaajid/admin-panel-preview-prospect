import mongoose from "mongoose";

// Reuse one connection pool across requests and Next.js development reloads.
const cache = globalThis.colourpressMongo ??= { connection: null, promise: null };

export default async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing from the server environment.");
  if (cache.connection?.connection.readyState === 1) return cache.connection;

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      family: 4,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
      bufferCommands: false,
      ...(process.env.COLOURPRESS_READ_ONLY_PREVIEW === "1" ? { autoIndex: false, autoCreate: false } : {}),
    });
  }
  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } finally {
    // Allow a later request to retry after a failed or closed connection.
    cache.promise = null;
  }
}
