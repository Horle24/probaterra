import fs from "fs";
import path from "path";
import { User, SavedCase } from "@/lib/types";

/**
 * MVP DATA LAYER
 * -----------------------------------------------------------------------
 * A small JSON-file-backed store, chosen deliberately for this MVP over a
 * real database engine: it needs zero native binaries, zero external
 * services, and zero setup beyond `npm install` — which matters a lot
 * for a fast local demo. Reads/writes are synchronous and the whole file
 * is loaded into memory per request, which is completely fine at MVP
 * scale (a handful of lawyers, a few hundred cases) but won't scale to
 * production traffic or concurrent writers.
 *
 * Every function here is intentionally small and behind a clean
 * interface (`getUserByEmail`, `createCase`, etc.) so swapping this for
 * a real database — Postgres + Prisma, or Postgres + Drizzle — later is
 * a matter of reimplementing this one file. No caller code should need
 * to change.
 *
 * Concurrency note: writes use a simple read-modify-write pattern. This
 * is NOT safe under concurrent writers in a multi-instance deployment.
 * Fine for local dev / single-instance MVP demo; replace before scaling.
 */

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const CASES_FILE = path.join(DATA_DIR, "cases.json");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  ensureDataDir();
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
    return fallback;
  }
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(filePath: string, data: T): void {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// ---------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------

function readUsers(): User[] {
  return readJsonFile<User[]>(USERS_FILE, []);
}

function writeUsers(users: User[]): void {
  writeJsonFile(USERS_FILE, users);
}

export function getUserByEmail(email: string): User | null {
  const users = readUsers();
  const normalized = email.trim().toLowerCase();
  return users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export function getUserById(id: string): User | null {
  const users = readUsers();
  return users.find((u) => u.id === id) ?? null;
}

export function createUser(user: User): User {
  const users = readUsers();
  users.push(user);
  writeUsers(users);
  return user;
}

// ---------------------------------------------------------------------
// Cases
// ---------------------------------------------------------------------

function readCases(): SavedCase[] {
  return readJsonFile<SavedCase[]>(CASES_FILE, []);
}

function writeCases(cases: SavedCase[]): void {
  writeJsonFile(CASES_FILE, cases);
}

export function listCasesForUser(userId: string): SavedCase[] {
  return readCases()
    .filter((c) => c.userId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getCaseById(caseId: string, userId: string): SavedCase | null {
  const found = readCases().find((c) => c.id === caseId);
  if (!found || found.userId !== userId) return null; // scoped to owner
  return found;
}

export function upsertCase(savedCase: SavedCase): SavedCase {
  const cases = readCases();
  const index = cases.findIndex((c) => c.id === savedCase.id);
  if (index === -1) {
    cases.push(savedCase);
  } else {
    cases[index] = savedCase;
  }
  writeCases(cases);
  return savedCase;
}
