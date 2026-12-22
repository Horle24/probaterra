import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCaseById } from "@/lib/db/store";

/**
 * GET /api/cases/[id]
 * Fetches a single saved case, scoped to the authenticated user — a
 * lawyer can never fetch another lawyer's case even by guessing the id,
 * since `getCaseById` checks ownership before returning anything.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  const found = await getCaseById(id, session.user.id);

  if (!found) {
    return NextResponse.json({ error: "Case not found." }, { status: 404 });
  }

  return NextResponse.json({ case: found });
}
