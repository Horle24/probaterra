"use client";

import * as React from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, Loader2 } from "lucide-react";
import { CheckoutSession } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export function PaywallCard({
  open,
  onOpenChange,
  session,
  onPaymentConfirmed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: CheckoutSession | null;
  onPaymentConfirmed: (sessionId: string) => void;
}) {
  const [processing, setProcessing] = React.useState(false);

  if (!session) return null;

  const activeSession = session;

  async function handlePay() {
    setProcessing(true);
    try {
      const res = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: activeSession.sessionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Payment failed");
      onPaymentConfirmed(activeSession.sessionId);
    } catch (err) {
      console.error(err);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-md">
        <div className="px-6 py-6">
          <div className="mb-5 flex items-center gap-2">
            <CreditCard className="text-slate-700" size={20} />
            <h3 className="text-base font-semibold text-slate-900">Mock Stripe Checkout</h3>
          </div>

          <div className="mb-5 flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
            <span className="text-sm text-slate-600">1 Document Download Token</span>
            <span className="text-sm font-semibold text-slate-900">
              {formatCurrency(session.amount, session.currency)}
            </span>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Card number</Label>
              <Input defaultValue="4242 4242 4242 4242" disabled />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Expiry</Label>
                <Input defaultValue="12 / 34" disabled />
              </div>
              <div className="space-y-1.5">
                <Label>CVC</Label>
                <Input defaultValue="123" disabled />
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            This is a simulated checkout for MVP demo purposes — no real card network is
            contacted. Swap in the real Stripe Elements + PaymentIntent flow before launch.
          </p>

          <Button className="mt-5 w-full" size="lg" onClick={handlePay} disabled={processing}>
            {processing ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Processing payment…
              </>
            ) : (
              `Pay ${formatCurrency(session.amount, session.currency)}`
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
