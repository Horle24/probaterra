import { NextRequest, NextResponse } from "next/server";
import { buildDocumentPacket } from "@/lib/pdf/buildPacket";
import { getMockSession } from "@/lib/stripeMock";
import { IntakeData } from "@/lib/types";

/**
 * POST /api/documents/finalize
 * Regenerates the document packet WITHOUT the watermark and with a
 * verification time-stamp footer instead. Requires a `sessionId` for a
 * mock Stripe session that has already been confirmed as paid — this is
 * the server-side gate that should be replaced with real Stripe webhook
 * verification in production (never trust a client-supplied "paid" flag).
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { intake: IntakeData; sessionId: string };
    const { intake, sessionId } = body;

    if (!sessionId) {
      return NextResponse.json({ error: "Missing sessionId." }, { status: 400 });
    }

    const session = getMockSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: "Unknown checkout session." }, { status: 404 });
    }
    if (session.status !== "paid") {
      return NextResponse.json(
        { error: "Payment not confirmed for this session." },
        { status: 402 }
      );
    }

    if (!intake?.estate?.deceasedName) {
      return NextResponse.json(
        { error: "Incomplete intake data — missing estate basics." },
        { status: 400 }
      );
    }

    const packet = await buildDocumentPacket(intake, { watermarked: false });

    return NextResponse.json(packet);
  } catch (err) {
    console.error("Final packet generation failed:", err);
    return NextResponse.json({ error: "Failed to generate final document packet." }, { status: 500 });
  }
}
