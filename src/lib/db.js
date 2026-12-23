import mongoose from "mongoose";

const globalForMongoose = globalThis;

if (!globalForMongoose.__vibesphereMongoose) {
  globalForMongoose.__vibesphereMongoose = { conn: null, promise: null };
}

const cached = globalForMongoose.__vibesphereMongoose;

export async function connectDB() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not defined. Add it to your .env.local file.");
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export async function tryConnectDB() {
  if (!process.env.MONGODB_URI) {
    return { connected: false, reason: "MONGODB_URI missing" };
  }
  try {
    await connectDB();
    return { connected: true, reason: null };
  } catch (err) {
    return { connected: false, reason: err?.message || "MongoDB connection failed" };
  }
}

export default connectDB;
