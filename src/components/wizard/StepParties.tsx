"use client";

import * as React from "react";
import { useWizard } from "@/store/wizardStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePicker } from "./SignaturePicker";
import { PacketParties, SignatureData } from "@/lib/types";
import { FileText, Building2, Landmark } from "lucide-react";

export function StepParties({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { parties, setParties, overstayChoice } = useWizard();

  // Overstay days (only relevant when overstayChoice === "yes")
  const [overstayDays, setOverstayDays] = React.useState<number | "">(
    parties?.overstayDays ?? ""
  );

  // Lawyer signature
  const [lawyerSig, setLawyerSig] = React.useState<SignatureData | null>(
    parties?.lawyerSignature ?? null
  );

  // Insurance
  const [insuranceCompany, setInsuranceCompany] = React.useState(
    parties?.insurance?.companyName ?? ""
  );
  const [insuranceAddress, setInsuranceAddress] = React.useState(
    parties?.insurance?.companyAddress ?? ""
  );
  const [insuranceHead, setInsuranceHead] = React.useState(
    parties?.insurance?.headName ?? ""
  );
  const [insuranceSig, setInsuranceSig] = React.useState<SignatureData | null>(
    parties?.insurance?.signature ?? null
  );

  // Embassy
  const [embassyOfficer, setEmbassyOfficer] = React.useState(
    parties?.embassy?.officerName ?? ""
  );
  const [embassyTitle, setEmbassyTitle] = React.useState(
    parties?.embassy?.officerTitle ?? "Senior Consular Officer"
  );
  const [embassySig, setEmbassySig] = React.useState<SignatureData | null>(
    parties?.embassy?.signature ?? null
  );

  const canContinue =
    lawyerSig?.name &&
    insuranceCompany.trim() &&
    insuranceHead.trim() &&
    insuranceSig?.name &&
    embassyOfficer.trim() &&
    embassySig?.name &&
    (overstayChoice !== "yes" || (typeof overstayDays === "number" && overstayDays > 0));

  function handleContinue() {
    if (!lawyerSig || !insuranceSig || !embassySig) return;

    const p: PacketParties = {
      lawyerSignature: lawyerSig,
      insurance: {
        companyName: insuranceCompany.trim(),
        companyAddress: insuranceAddress.trim() || undefined,
        headName: insuranceHead.trim(),
        signature: insuranceSig,
      },
      embassy: {
        officerName: embassyOfficer.trim(),
        officerTitle: embassyTitle.trim() || "Consular Officer",
        signature: embassySig,
      },
      overstayDays: typeof overstayDays === "number" ? overstayDays : undefined,
    };

    setParties(p);
    onNext();
  }

  return (
    <div className="space-y-5">

      {/* Overstay days box — only shown when user declared yes at Step 0 */}
      {overstayChoice === "yes" && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600">
                <FileText size={16} className="text-white" />
              </div>
              <div>
                <CardTitle className="text-red-900">Overstay Duration</CardTitle>
                <CardDescription className="mt-0.5 text-red-700">
                  How many days did the overstay last? This figure is used in the
                  Mitigation Letter, Fine Waiver Petition, and Embassy Clearance Letter.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="w-36 space-y-1.5">
                <Label className="text-red-800">Days overstayed</Label>
                <Input
                  type="number"
                  min={1}
                  max={3650}
                  placeholder="e.g. 49"
                  value={overstayDays}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setOverstayDays(isNaN(v) ? "" : v);
                  }}
                  className="border-red-300 focus-visible:ring-red-400"
                />
              </div>
              {typeof overstayDays === "number" && overstayDays > 0 && (
                <p className="mt-5 text-sm text-red-700">
                  {overstayDays} days beyond the permitted period.
                  Estimated fine: <strong>USD ${(overstayDays * 50).toLocaleString()}</strong> (illustrative).
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Section A: Lawyer / Filing Counsel */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
              <FileText size={16} className="text-white" />
            </div>
            <div>
              <CardTitle>A — Lawyer / Filing Counsel Signature</CardTitle>
              <CardDescription className="mt-0.5">
                Used on: Affidavit of Assets &amp; Lineage
                {overstayChoice === "yes" ? ", Overstay Mitigation Letter, Fine Waiver Petition" : ""}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <SignaturePicker
            label="Filing Lawyer / Counsel"
            value={lawyerSig}
            onChange={setLawyerSig}
          />
        </CardContent>
      </Card>

      {/* Section B: Insurance Company */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
              <Building2 size={16} className="text-white" />
            </div>
            <div>
              <CardTitle>B — Property Insurance Company</CardTitle>
              <CardDescription className="mt-0.5">
                Used on: Cover Letter (issued by the insurance company)
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Insurance company name</Label>
              <Input
                placeholder="e.g. Mutual Heritage Property Insurance Ltd."
                value={insuranceCompany}
                onChange={(e) => setInsuranceCompany(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Company address (optional)</Label>
              <Input
                placeholder="e.g. 14 Victoria Street, London, UK"
                value={insuranceAddress}
                onChange={(e) => setInsuranceAddress(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Head of insurance / signatory name</Label>
              <Input
                placeholder="e.g. Jonathan Clarke, Chief Underwriter"
                value={insuranceHead}
                onChange={(e) => setInsuranceHead(e.target.value)}
              />
            </div>
          </div>
          <SignaturePicker
            label="Head of Insurance Signature"
            value={insuranceSig}
            onChange={setInsuranceSig}
          />
        </CardContent>
      </Card>

      {/* Section C: Embassy Consular Officer */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
              <Landmark size={16} className="text-white" />
            </div>
            <div>
              <CardTitle>C — Embassy Consular Officer</CardTitle>
              <CardDescription className="mt-0.5">
                Used on: Embassy Clearance Letter (embassy&apos;s own signatory)
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Officer&apos;s full name</Label>
              <Input
                placeholder="e.g. Dr. Amelia Watts"
                value={embassyOfficer}
                onChange={(e) => setEmbassyOfficer(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Officer&apos;s title</Label>
              <Input
                placeholder="e.g. Senior Consular Officer"
                value={embassyTitle}
                onChange={(e) => setEmbassyTitle(e.target.value)}
              />
            </div>
          </div>
          <SignaturePicker
            label="Embassy Consular Officer Signature"
            value={embassySig}
            onChange={setEmbassySig}
          />
        </CardContent>
      </Card>

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onBack} size="lg">Back</Button>
        <Button onClick={handleContinue} disabled={!canContinue} size="lg">
          Continue to Review
        </Button>
      </div>
    </div>
  );
}
