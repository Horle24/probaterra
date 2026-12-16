import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listCasesForUser, upsertCase } from "@/lib/db/store";
import { generateId } from "@/lib/utils";
import { SavedCase } from "@/lib/types";

/**
 * GET /api/cases
 * Lists all cases belonging to the authenticated user, most recently
 * updated first.
 */
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const cases = await listCasesForUser(session.user.id);
  return NextResponse.json({ cases });
}

/**
 * POST /api/cases
 * Creates or updates a saved case for the authenticated user. The wizard
 * calls this after generating a preview and again after finalizing, so a
 * case's `status` and `lastPacket` stay in sync with what's actually been
 * generated.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const now = new Date().toISOString();

    const savedCase: SavedCase = {
      id: body.id || generateId("case"),
      userId: session.user.id,
      estate: body.estate,
      flights: body.flights ?? [],
      presence: body.presence ?? null,
      overstayChoice: body.overstayChoice ?? null,
      parties: body.parties ?? null,
      status: body.status ?? "draft",
      lastPacket: body.lastPacket,
      createdAt: body.createdAt || now,
      updatedAt: now,
    };

    const saved = await upsertCase(savedCase);
    return NextResponse.json({ case: saved });
  } catch (err) {
    console.error("Failed to save case:", err);
    return NextResponse.json({ error: "Failed to save case." }, { status: 500 });
  }
}
