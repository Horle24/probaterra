import { Collection, WithId } from "mongodb";
import clientPromise, { DB_NAME } from "./mongodb";
import { User, SavedCase } from "@/lib/types";

/**
 * MongoDB DATA LAYER
 * -----------------------------------------------------------------------
 * Drop-in replacement for the previous file-based JSON store. Every
 * function signature is identical — no caller code needed to change.
 *
 * Collections:
 *   - users    — one document per registered lawyer account
 *   - cases    — one document per saved case, scoped to a userId
 *
 * Indexes are created automatically on first use (see ensureIndexes).
 * For production, consider creating them explicitly in Atlas instead.
 */

async function getDb() {
  const client = await clientPromise;
  return client.db(DB_NAME);
}

async function usersCollection(): Promise<Collection<User>> {
  const db = await getDb();
  const col = db.collection<User>("users");
  // Ensure unique index on email — safe to call repeatedly (no-op if exists)
  await col.createIndex({ email: 1 }, { unique: true, background: true });
  return col;
}

async function casesCollection(): Promise<Collection<SavedCase>> {
  const db = await getDb();
  const col = db.collection<SavedCase>("cases");
  await col.createIndex({ userId: 1, updatedAt: -1 }, { background: true });
  await col.createIndex({ id: 1 }, { unique: true, background: true });
  return col;
}

// Strip MongoDB's internal _id from returned documents
function stripId<T>(doc: WithId<T>): T {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { _id, ...rest } = doc as WithId<Record<string, unknown>>;
  return rest as T;
}

// -----------------------------------------------------------------------
// Users
// -----------------------------------------------------------------------

export async function getUserByEmail(email: string): Promise<User | null> {
  const col = await usersCollection();
  const doc = await col.findOne({ email: email.trim().toLowerCase() });
  return doc ? stripId(doc) : null;
}

export async function getUserById(id: string): Promise<User | null> {
  const col = await usersCollection();
  const doc = await col.findOne({ id });
  return doc ? stripId(doc) : null;
}

export async function createUser(user: User): Promise<User> {
  const col = await usersCollection();
  // Normalise email to lowercase before storing
  const normalised = { ...user, email: user.email.trim().toLowerCase() };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await col.insertOne(normalised as any);
  return normalised;
}

// -----------------------------------------------------------------------
// Cases
// -----------------------------------------------------------------------

export async function listCasesForUser(userId: string): Promise<SavedCase[]> {
  const col = await casesCollection();
  const docs = await col
    .find({ userId })
    .sort({ updatedAt: -1 })
    .toArray();
  return docs.map(stripId);
}

export async function getCaseById(
  caseId: string,
  userId: string
): Promise<SavedCase | null> {
  const col = await casesCollection();
  const doc = await col.findOne({ id: caseId });
  // Ownership check — never return another user's case
  if (!doc || doc.userId !== userId) return null;
  return stripId(doc);
}

export async function upsertCase(savedCase: SavedCase): Promise<SavedCase> {
  const col = await casesCollection();
  await col.replaceOne(
    { id: savedCase.id },
    savedCase,
    { upsert: true }
  );
  return savedCase;
}
