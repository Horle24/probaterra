import { NextRequest, NextResponse } from "next/server";
import { createMockCheckoutSession } from "@/lib/stripeMock";

/**
 * POST /api/checkout
 * Creates a mock Stripe Checkout Session for purchasing one download
 * token. Swap the body of this handler for a real
 * `stripe.checkout.sessions.create(...)` call (with line_items, a real
 * price ID, success_url/cancel_url) when going to production — the
 * response shape here intentionally mirrors what the client needs either
 * way.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const tokens = typeof body?.tokens === "number" && body.tokens > 0 ? body.tokens : 1;

    const session = createMockCheckoutSession(tokens);

    return NextResponse.json(session);
  } catch (err) {
    console.error("Checkout session creation failed:", err);
    return NextResponse.json({ error: "Failed to create checkout session." }, { status: 500 });
  }
}
