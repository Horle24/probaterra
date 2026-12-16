"use client";

import { useWizard } from "@/store/wizardStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { JURISDICTIONS } from "@/lib/types";

export function StepEstateBasics({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { estate, updateEstate } = useWizard();

  const canContinue =
    estate.deceasedName.trim().length > 0 &&
    estate.dateOfDeath.length > 0 &&
    estate.countryOfDomicile.trim().length > 0 &&
    estate.targetJurisdiction.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Step 1 — Estate Basics</CardTitle>
        <CardDescription>
          Core details about the deceased and the cross-border probate matter.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="deceasedName">Deceased&apos;s Full Name</Label>
            <Input
              id="deceasedName"
              placeholder="e.g. Margaret Adeyemi Okafor"
              value={estate.deceasedName}
              onChange={(e) => updateEstate({ deceasedName: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dateOfDeath">Date of Death</Label>
            <Input
              id="dateOfDeath"
              type="date"
              value={estate.dateOfDeath}
              onChange={(e) => updateEstate({ dateOfDeath: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="countryOfDomicile">Country of Domicile</Label>
            <Input
              id="countryOfDomicile"
              placeholder="e.g. Nigeria"
              value={estate.countryOfDomicile}
              onChange={(e) => updateEstate({ countryOfDomicile: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="targetJurisdiction">Target Jurisdiction</Label>
            <Select
              id="targetJurisdiction"
              value={estate.targetJurisdiction}
              onChange={(e) =>
                updateEstate({ targetJurisdiction: e.target.value as typeof estate.targetJurisdiction })
              }
            >
              <option value="">Select jurisdiction…</option>
              {JURISDICTIONS.map((j) => (
                <option key={j.value} value={j.value}>
                  {j.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Filing details (optional, appears on documents)
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="caseReference">Case Reference</Label>
              <Input
                id="caseReference"
                placeholder="e.g. CBL-2026-0142"
                value={estate.caseReference}
                onChange={(e) => updateEstate({ caseReference: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filingLawyerName">Filing Lawyer Name</Label>
              <Input
                id="filingLawyerName"
                placeholder="e.g. Chidi Nwosu, Esq."
                value={estate.filingLawyerName}
                onChange={(e) => updateEstate({ filingLawyerName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="filingLawyerFirm">Filing Law Firm</Label>
              <Input
                id="filingLawyerFirm"
                placeholder="e.g. Nwosu & Partners LLP"
                value={estate.filingLawyerFirm}
                onChange={(e) => updateEstate({ filingLawyerFirm: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={onBack} size="lg">
            Back
          </Button>
          <Button disabled={!canContinue} onClick={onNext} size="lg">
            Continue to Flight Tickets
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
