"use client";

import * as React from "react";
import { useWizard } from "@/store/wizardStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileCheck2, FileX2 } from "lucide-react";
import { GeneratedPacket, CheckoutSession, JURISDICTIONS } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { PdfPreviewModal } from "@/components/documents/PdfPreviewModal";
import { PaywallCard } from "@/components/documents/PaywallCard";

function jurisdictionLabel(value: string): string {
  return JURISDICTIONS.find((j) => j.value === value)?.label ?? value;
}

export function StepReview({ onBack }: { onBack: () => void }) {
  const { estate, flights, presence, caseId, setCaseId, getIntakeData } = useWizard();

  const [generating, setGenerating] = React.useState(false);
  const [packet, setPacket] = React.useState<GeneratedPacket | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);

  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [session, setSession] = React.useState<CheckoutSession | null>(null);

  const [finalizing, setFinalizing] = React.useState(false);
  const [downloadReady, setDownloadReady] = React.useState(false);

  async function saveCase(
    status: "draft" | "previewed" | "finalized",
    lastPacket?: { packetId: string; watermarked: boolean; generatedAt: string }
  ) {
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: caseId ?? undefined,
          estate,
          flights,
          presence,
          status,
          lastPacket,
        }),
      });
      const data = await res.json();
      if (res.ok && data.case?.id) {
        setCaseId(data.case.id);
      }
    } catch (err) {
      // Saving the case is best-effort — never block the document flow
      // (preview, payment, download) on it.
      console.error("Failed to save case:", err);
    }
  }

  async function handleGeneratePreview() {
    setGenerating(true);
    try {
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(getIntakeData()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to generate");
      setPacket(data);
      setPreviewOpen(true);
      await saveCase("previewed", {
        packetId: data.packetId,
        watermarked: data.watermarked,
        generatedAt: data.generatedAt,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  }

  async function handleProceedToCheckout() {
    setPreviewOpen(false);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokens: 1 }),
      });
      const data = await res.json();
      setSession(data);
      setCheckoutOpen(true);
    } catch (err) {
      console.error(err);
    }
  }

  async function handlePaymentConfirmed(sessionId: string) {
    setCheckoutOpen(false);
    setFinalizing(true);
    try {
      const res = await fetch("/api/documents/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intake: getIntakeData(), sessionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to finalize");

      // Trigger an automatic download of the clean PDF.
      const byteChars = atob(data.pdfBase64);
      const byteNumbers = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `Probaterra_${estate.deceasedName.replace(/\s+/g, "_") || "packet"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setDownloadReady(true);
      await saveCase("finalized", {
        packetId: data.packetId,
        watermarked: data.watermarked,
        generatedAt: data.generatedAt,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setFinalizing(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Step 4 — Review & Generate</CardTitle>
        <CardDescription>
          Confirm the details below, then generate the watermarked preview packet.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <SummaryRow label="Deceased" value={estate.deceasedName || "—"} />
          <SummaryRow label="Date of Death" value={formatDate(estate.dateOfDeath)} />
          <SummaryRow label="Domicile" value={estate.countryOfDomicile || "—"} />
          <SummaryRow
            label="Target Jurisdiction"
            value={jurisdictionLabel(estate.targetJurisdiction || "—")}
          />
          <SummaryRow label="Flight Tickets" value={`${flights.length} uploaded`} />
          <SummaryRow
            label="Total Presence"
            value={`${presence?.totalConsecutiveDays ?? 0} days`}
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Documents to be generated
          </p>
          <div className="space-y-2">
            <DocRow title="Affidavit of Assets & Lineage" included />
            <DocRow title="Chronological Travel Timeline Schedule" included />
            <DocRow
              title="Overstay Penalty Mitigation Letter"
              included={!!presence?.overstayDetected}
            />
          </div>
        </div>

        {downloadReady && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <FileCheck2 size={16} />
            Final document packet downloaded with verification time-stamp applied.
          </div>
        )}

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={onBack} size="lg">
            Back
          </Button>
          <Button size="lg" onClick={handleGeneratePreview} disabled={generating}>
            {generating ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Generating preview…
              </>
            ) : (
              "Generate Document Preview"
            )}
          </Button>
        </div>
      </CardContent>

      <PdfPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        packet={packet}
        onProceedToCheckout={handleProceedToCheckout}
      />

      <PaywallCard
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        session={session}
        onPaymentConfirmed={handlePaymentConfirmed}
      />

      {finalizing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50">
          <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-4 shadow-xl">
            <Loader2 className="animate-spin text-slate-700" size={20} />
            <span className="text-sm font-medium text-slate-700">
              Applying verification time-stamp and preparing download…
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 px-4 py-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-900">{value}</p>
    </div>
  );
}

function DocRow({ title, included }: { title: string; included: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5">
      <div className="flex items-center gap-2">
        {included ? (
          <FileCheck2 size={16} className="text-emerald-600" />
        ) : (
          <FileX2 size={16} className="text-slate-300" />
        )}
        <span className={`text-sm ${included ? "text-slate-900" : "text-slate-400"}`}>{title}</span>
      </div>
      <Badge variant={included ? "success" : "outline"}>{included ? "Included" : "Omitted"}</Badge>
    </div>
  );
}
