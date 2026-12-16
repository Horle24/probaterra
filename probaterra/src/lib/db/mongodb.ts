import { MongoClient } from "mongodb";

/**
 * MongoDB connection singleton.
 *
 * In a serverless environment (Vercel), each function invocation may
 * reuse a warm container — so we cache the client promise on the global
 * object to avoid opening a new connection on every request. This is
 * the standard Next.js + MongoDB pattern recommended by Vercel.
 *
 * MONGODB_URI must be set in your environment variables:
 *   - Locally:  add to .env.local
 *   - Vercel:   Settings → Environment Variables → MONGODB_URI
 */

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error(
    "MONGODB_URI environment variable is not set. " +
    "Add it to .env.local for local development, " +
    "or to Vercel Environment Variables for production."
  );
}

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

declare global {
  // Using var is required by TypeScript for global namespace augmentation
  var _mongoClientPromise: Promise<MongoClient> | undefined; // NOSONAR
}

if (process.env.NODE_ENV === "development") {
  // In development, use a global variable so the connection
  // is reused across hot-reloads (avoids connection limit exhaustion).
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  // In production (Vercel), create a new client per cold start.
  // Warm containers will reuse this module-level promise.
  client = new MongoClient(uri);
  clientPromise = client.connect();
}

export default clientPromise;

/** Database name — change this if you want a different Atlas DB name */
export const DB_NAME = "probaterra";
