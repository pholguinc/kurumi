import mongoose from "mongoose";
import { env } from "~/shared/env.ts";

/**
 * Connects to MongoDB using MONGODB_URI from environment variables.
 */
export async function connectDatabase(): Promise<void> {
  if (!env.MONGODB_URI) {
    console.warn(
      "⚠️ MONGODB_URI is not set in .env. Database features (/proyecto) will not work until configured."
    );
    return;
  }

  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log("✅ Connected to MongoDB.");
  } catch (error) {
    console.error("❌ Failed to connect to MongoDB:", error);
  }
}
