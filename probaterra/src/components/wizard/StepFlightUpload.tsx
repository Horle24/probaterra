"use client";

import * as React from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, FileText, X, Loader2, AlertTriangle } from "lucide-react";
import { useWizard } from "@/store/wizardStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate, cn } from "@/lib/utils";

interface UploadingFile {
  name: string;
  progress: "uploading" | "done" | "error";
  warning?: string;
}

export function StepFlightUpload({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { flights, addFlight, removeFlight, estate } = useWizard();
  const [uploading, setUploading] = React.useState<UploadingFile[]>([]);

  const onDrop = React.useCallback(
    async (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        setUploading((prev) => [...prev, { name: file.name, progress: "uploading" }]);

        try {
          const formData = new FormData();
          formData.append("file", file);
          if (estate.targetJurisdiction) {
            formData.append("targetJurisdiction", estate.targetJurisdiction);
          }

          const res = await fetch("/api/ocr/extract", { method: "POST", body: formData });
          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.error ?? "Extraction failed");
          }

          addFlight(data.flight);

          setUploading((prev) =>
            prev.map((u) =>
              u.name === file.name
                ? { ...u, progress: "done", warning: data.warnings?.[0] }
                : u
            )
          );
        } catch (err) {
          console.error(err);
          setUploading((prev) =>
            prev.map((u) => (u.name === file.name ? { ...u, progress: "error" } : u))
          );
        }
      }
    },
    [addFlight, estate.targetJurisdiction]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
    },
    multiple: true,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Step 2 — Flight Ticket Uploader</CardTitle>
        <CardDescription>
          Upload PDF or image flight tickets. We extract departure/arrival dates, airline, and
          destination automatically via OCR.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div
          {...getRootProps()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
            isDragActive ? "border-slate-900 bg-slate-50" : "border-slate-300 hover:bg-slate-50"
          )}
        >
          <input {...getInputProps()} />
          <UploadCloud className="text-slate-400" size={32} />
          <p className="text-sm font-medium text-slate-700">
            Drag flight tickets here, or click to browse
          </p>
          <p className="text-xs text-slate-400">Supports PDF, PNG, JPEG · OCR runs automatically</p>
        </div>

        {uploading.filter((u) => u.progress === "uploading").length > 0 && (
          <div className="space-y-2">
            {uploading
              .filter((u) => u.progress === "uploading")
              .map((u) => (
                <div
                  key={u.name}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600"
                >
                  <Loader2 size={14} className="animate-spin" />
                  Extracting data from {u.name}…
                </div>
              ))}
          </div>
        )}

        {flights.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Extracted flights ({flights.length})
            </p>
            {flights.map((flight) => (
              <div
                key={flight.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="flex gap-3">
                  <FileText size={18} className="mt-0.5 text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{flight.fileName}</p>
                    <p className="text-xs text-slate-500">
                      {flight.airline} · {flight.origin} → {flight.destination}
                    </p>
                    <p className="text-xs text-slate-500">
                      Departs {formatDate(flight.departureDate)} · Arrives{" "}
                      {formatDate(flight.arrivalDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={flight.confidence >= 0.9 ? "success" : "warning"}>
                    {Math.round(flight.confidence * 100)}% confidence
                  </Badge>
                  <button
                    onClick={() => removeFlight(flight.id)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label={`Remove ${flight.fileName}`}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {flights.length === 0 && uploading.length === 0 && (
          <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle size={14} />
            Upload at least one flight ticket to calculate physical presence in the next step.
          </div>
        )}

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={onBack} size="lg">
            Back
          </Button>
          <Button disabled={flights.length === 0} onClick={onNext} size="lg">
            Continue to Presence Check
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
