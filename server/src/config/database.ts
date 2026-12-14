import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
