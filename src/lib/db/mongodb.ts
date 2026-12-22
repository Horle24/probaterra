import { MongoClient } from "mongodb";

/**
 * MongoDB connection, created lazily on first use.
 *
 * Why lazy: Next.js imports every route module while building ("Collecting
 * page data"). If we connected (or threw for a missing variable) at import
 * time, the build itself would fail whenever MONGODB_URI is absent or the
 * database is unreachable from the build machine. Connecting only when a
 * request actually needs the database keeps builds independent of it.
 *
 * The client promise is cached on `global` so warm serverless containers
 * (Vercel) and dev hot-reloads reuse one connection instead of opening a
 * new one per request.
 *
 * MONGODB_URI must be set at runtime:
 *   - Locally:  .env.local
 *   - Vercel:   Settings -> Environment Variables -> MONGODB_URI
 */

declare global {
  // Using var is required by TypeScript for global namespace augmentation
  var _mongoClientPromise: Promise<MongoClient> | undefined; // NOSONAR
}

/** Database name inside your Atlas cluster */
export const DB_NAME = "probaterra";

export function getClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    // Thrown at request time (not build time) so the error shows up clearly
    // in the function logs of whichever route needed the database.
    throw new Error(
      "MONGODB_URI environment variable is not set. " +
        "Add it to .env.local for local development, " +
        "or to Vercel Environment Variables for production, then redeploy."
    );
  }

  if (!global._mongoClientPromise) {
    global._mongoClientPromise = new MongoClient(uri).connect().catch((err) => {
      // Don't cache a failed connection: let the next request try again.
      global._mongoClientPromise = undefined;
      throw err;
    });
  }
  return global._mongoClientPromise;
}
