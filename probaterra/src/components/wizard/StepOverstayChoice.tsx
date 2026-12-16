"use client";

import * as React from "react";
import { useWizard } from "@/store/wizardStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function StepOverstayChoice({ onNext }: { onNext: () => void }) {
  const { overstayChoice, setOverstayChoice, parties, setParties } = useWizard();
  const [overstayDays, setOverstayDays] = React.useState<string>(
    String(parties?.overstayDays ?? "")
  );

  function handleChoice(choice: "yes" | "no") {
    setOverstayChoice(choice);
    if (choice === "no") {
      // Clear overstay days if switching to "no"
      if (parties) setParties({ ...parties, overstayDays: undefined });
    }
  }

  function handleContinue() {
    if (overstayChoice === "yes") {
      const days = parseInt(overstayDays, 10);
      if (parties) {
        setParties({ ...parties, overstayDays: isNaN(days) ? undefined : days });
      }
    }
    onNext();
  }

  const canContinue =
    overstayChoice === "no" ||
    (overstayChoice === "yes" && parseInt(overstayDays, 10) > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Before we begin — did an immigration overstay occur?</CardTitle>
        <CardDescription>
          Your answer determines which documents we prepare. You can still
          change this at the Review step if the flight data tells a different story.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">

        {/* Yes card */}
        <button
          onClick={() => handleChoice("yes")}
          className={cn(
            "w-full rounded-xl border-2 p-5 text-left transition-all",
            "hover:border-red-400 hover:bg-red-50",
            overstayChoice === "yes" ? "border-red-500 bg-red-50" : "border-slate-200 bg-white"
          )}
        >
          <div className="flex items-start gap-4">
            <AlertTriangle
              size={28}
              className={cn("mt-0.5 shrink-0", overstayChoice === "yes" ? "text-red-600" : "text-slate-400")}
            />
            <div>
              <p className="font-semibold text-slate-900">Yes — an overstay occurred</p>
              <p className="mt-1 text-sm text-slate-500">
                The deceased or traveller exceeded the permitted stay. We will prepare:
                Travel Timeline, Affidavit, Overstay Mitigation Letter, Fine Waiver
                Petition, Embassy Clearance Letter, and a Cover Letter.
              </p>
            </div>
          </div>
        </button>

        {/* Overstay days input — only shown when "Yes" is selected */}
        {overstayChoice === "yes" && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
              <AlertTriangle size={16} />
              Enter the exact number of overstayed days
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="overstay-days" className="text-slate-700">
                Number of days beyond permitted stay
              </Label>
              <div className="flex items-center gap-3 max-w-xs">
                <Input
                  id="overstay-days"
                  type="number"
                  min="1"
                  max="3650"
                  placeholder="e.g. 49"
                  value={overstayDays}
                  onChange={(e) => setOverstayDays(e.target.value)}
                  className="w-32"
                />
                <span className="text-sm text-slate-500">days over the limit</span>
              </div>
              <p className="text-xs text-slate-500">
                This appears in the Fine Waiver Petition and overstay mitigation letter.
                The fine estimate is calculated at USD $50/day overstayed.
              </p>
            </div>
          </div>
        )}

        {/* No card */}
        <button
          onClick={() => handleChoice("no")}
          className={cn(
            "w-full rounded-xl border-2 p-5 text-left transition-all",
            "hover:border-emerald-400 hover:bg-emerald-50",
            overstayChoice === "no" ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white"
          )}
        >
          <div className="flex items-start gap-4">
            <CheckCircle2
              size={28}
              className={cn("mt-0.5 shrink-0", overstayChoice === "no" ? "text-emerald-600" : "text-slate-400")}
            />
            <div>
              <p className="font-semibold text-slate-900">No — travel was within permitted limits</p>
              <p className="mt-1 text-sm text-slate-500">
                Stay was within the allowed period. We will prepare: Travel
                Timeline, Affidavit, Embassy Clearance Letter, and a Cover
                Letter confirming lawful presence.
              </p>
            </div>
          </div>
        </button>

        <div className="flex justify-end pt-2">
          <Button onClick={handleContinue} disabled={!canContinue} size="lg">
            Continue to Estate Basics
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
