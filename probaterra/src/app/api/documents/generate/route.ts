import { NextRequest, NextResponse } from "next/server";
import { buildDocumentPacket } from "@/lib/pdf/buildPacket";
import { IntakeData } from "@/lib/types";

/**
 * POST /api/documents/generate
 * Builds the full document packet from intake data with the diagonal
 * "PREVIEW ONLY" watermark applied — this is the version shown in the
 * paywall preview before the user pays for a token.
 */
export async function POST(req: NextRequest) {
  try {
    const intake = (await req.json()) as IntakeData;

    if (!intake?.estate?.deceasedName) {
      return NextResponse.json(
        { error: "Incomplete intake data — missing estate basics." },
        { status: 400 }
      );
    }

    const packet = await buildDocumentPacket(intake, { watermarked: true });

    return NextResponse.json(packet);
  } catch (err) {
    console.error("Packet generation failed:", err);
    return NextResponse.json({ error: "Failed to generate document packet." }, { status: 500 });
  }
}
