"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GeneratedPacket } from "@/lib/types";
import { ShieldCheck, Lock } from "lucide-react";

export function PdfPreviewModal({
  open,
  onOpenChange,
  packet,
  onProceedToCheckout,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packet: GeneratedPacket | null;
  onProceedToCheckout: () => void;
}) {
  if (!packet) return null;

  const pdfUrl = `data:application/pdf;base64,${packet.pdfBase64}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)}>
        <div className="flex flex-col">
          <div className="border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-semibold text-slate-900">Document Packet Preview</h3>
            <p className="text-sm text-slate-500">
              {packet.documents.filter((d) => d.included).length} document
              {packet.documents.filter((d) => d.included).length !== 1 ? "s" : ""} generated ·
              watermarked preview
            </p>
          </div>

          <div className="relative bg-slate-100">
            <iframe
              src={pdfUrl}
              title="Document packet preview"
              className="h-[60vh] w-full"
            />
          </div>

          <div className="space-y-3 px-6 py-5">
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
              <Lock size={16} className="shrink-0 text-slate-400" />
              This preview is watermarked and not valid for filing. Purchase a token to unlock a
              clean, verification-stamped copy.
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <ShieldCheck size={16} className="text-slate-400" />
                Final copy includes a cryptographic verification time-stamp
              </div>
              <Button size="lg" onClick={onProceedToCheckout}>
                Download Official Document (1 Token)
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
