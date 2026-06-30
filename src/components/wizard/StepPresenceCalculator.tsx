"use client";

import * as React from "react";
import { AlertOctagon, CheckCircle2 } from "lucide-react";
import { useWizard } from "@/store/wizardStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export function StepPresenceCalculator({
  onNext,
  onBack,
}: {
  onNext: () => void;
  onBack: () => void;
}) {
  const { presence, recalculatePresence } = useWizard();

  React.useEffect(() => {
    recalculatePresence();
    // Intentionally run once on mount — flights/jurisdiction are fixed by
    // the time the user reaches this step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Step 3 — Presence Calculator</CardTitle>
        <CardDescription>
          We total consecutive days in the target jurisdiction from the flight data you uploaded.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {presence && presence.segments.length > 0 ? (
          <div className="space-y-3">
            {presence.segments.map((seg, i) => (
              <div
                key={seg.flightId + i}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm"
              >
                <span className="text-slate-600">
                  {formatDate(seg.start)} → {formatDate(seg.end)}
                </span>
                <span className="font-medium text-slate-900">{seg.days} days</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">
            No matching entry/exit pairs were found for the target jurisdiction. Total presence is
            being treated as 0 days — review the uploaded flights if this looks wrong.
          </p>
        )}

        {presence?.overstayDetected ? (
          <div className="flex items-start gap-3 rounded-xl border-2 border-red-200 bg-red-50 px-5 py-4">
            <AlertOctagon className="mt-0.5 shrink-0 text-red-600" size={22} />
            <div>
              <p className="font-semibold text-red-800">
                Overstay Detected: Mitigation Document Required.
              </p>
              <p className="mt-1 text-sm text-red-700">
                Total presence of <strong>{presence.totalConsecutiveDays} days</strong> meets or
                exceeds the {presence.overstayThreshold}-day threshold. An Overstay Penalty
                Mitigation Letter will be automatically included in the generated document
                packet.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-xl border-2 border-emerald-200 bg-emerald-50 px-5 py-4">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={22} />
            <div>
              <p className="font-semibold text-emerald-800">No overstay flag triggered.</p>
              <p className="mt-1 text-sm text-emerald-700">
                Total presence of <strong>{presence?.totalConsecutiveDays ?? 0} days</strong> is
                under the {presence?.overstayThreshold ?? 90}-day threshold. The mitigation letter
                will be omitted from the packet.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={onBack} size="lg">
            Back
          </Button>
          <Button onClick={onNext} size="lg">
            Continue to Review
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
