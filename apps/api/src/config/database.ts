import mongoose from "mongoose";
import env from "./env.js";

let pendingConnect: Promise<typeof mongoose> | null = null;

export async function connectDatabase(
  uri = env.MONGODB_URI,
): Promise<typeof mongoose> {
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is required");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!pendingConnect) {
    mongoose.set("strictQuery", true);
    pendingConnect = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000 })
      .catch((err) => {
        pendingConnect = null;
        throw err;
      });
  }

  return pendingConnect;
}

export async function disconnectDatabase(): Promise<void> {
  pendingConnect = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
