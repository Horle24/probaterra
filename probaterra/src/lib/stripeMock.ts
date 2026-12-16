import { CheckoutSession, TOKEN_PRICE_USD } from "./types";
import { generateId } from "./utils";

/**
 * MOCK STRIPE LAYER
 * -----------------------------------------------------------------------
 * Mirrors the shape of a real Stripe Checkout Session so swapping this
 * for `stripe.checkout.sessions.create(...)` / a webhook handler later is
 * a near drop-in replacement. No real network calls or keys are used.
 *
 * In-memory store is fine for an MVP demo (single server instance,
 * no persistence needed). Replace with your DB + real Stripe webhook
 * verification before going to production.
 */

const sessions = new Map<string, CheckoutSession>();

export function createMockCheckoutSession(tokens = 1): CheckoutSession {
  const session: CheckoutSession = {
    sessionId: generateId("cs_test"),
    status: "requires_payment",
    amount: TOKEN_PRICE_USD * tokens,
    currency: "usd",
    tokens,
  };
  sessions.set(session.sessionId, session);
  return session;
}

export function confirmMockPayment(sessionId: string): CheckoutSession | null {
  const session = sessions.get(sessionId);
  if (!session) return null;
  session.status = "paid";
  sessions.set(sessionId, session);
  return session;
}

export function getMockSession(sessionId: string): CheckoutSession | null {
  return sessions.get(sessionId) ?? null;
}
