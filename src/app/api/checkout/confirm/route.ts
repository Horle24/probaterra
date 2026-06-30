import { NextRequest, NextResponse } from "next/server";
import { confirmMockPayment } from "@/lib/stripeMock";

/**
 * POST /api/checkout/confirm
 * Simulates the effect of a successful Stripe payment + webhook
 * (`checkout.session.completed`). In production this logic should live
 * in a webhook handler that verifies the Stripe signature — never mark a
 * session "paid" purely because the client says so. For this MVP demo,
 * the client calls this directly after the mock card form is "submitted."
 */
export async function POST(req: NextRequest) {
  try {
    const { sessionId } = (await req.json()) as { sessionId: string };

    if (!sessionId) {
      return NextResponse.json({ error: "Missing sessionId." }, { status: 400 });
    }

    const session = confirmMockPayment(sessionId);
    if (!session) {
      return NextResponse.json({ error: "Unknown checkout session." }, { status: 404 });
    }

    return NextResponse.json(session);
  } catch (err) {
    console.error("Payment confirmation failed:", err);
    return NextResponse.json({ error: "Failed to confirm payment." }, { status: 500 });
  }
}
