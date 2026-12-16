"use client";

import * as React from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, RefreshCw, Check } from "lucide-react";
import { SignatureData } from "@/lib/types";
import { generateAllVariants, SignatureVariant } from "@/lib/signatureGen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface SignaturePickerProps {
  label: string;
  value: SignatureData | null;
  onChange: (sig: SignatureData) => void;
}

export function SignaturePicker({ label, value, onChange }: SignaturePickerProps) {
  const [mode, setMode] = React.useState<"generate" | "upload">(
    value?.mode === "uploaded" ? "upload" : "generate"
  );
  const [name, setName] = React.useState(value?.name ?? "");
  const [variants, setVariants] = React.useState<SignatureVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = React.useState<number>(
    value?.variantIndex ?? 0
  );
  const [uploadPreview, setUploadPreview] = React.useState<string | null>(
    value?.mode === "uploaded" ? (value.imageDataUrl ?? null) : null
  );
  const [generated, setGenerated] = React.useState(false);

  // Auto-generate when name changes (debounced)
  React.useEffect(() => {
    if (!name.trim() || mode !== "generate") return;
    const t = setTimeout(() => {
      const v = generateAllVariants(name.trim());
      setVariants(v);
      setGenerated(true);
      // Auto-select first variant and notify parent
      onChange({
        mode: "generated",
        name: name.trim(),
        variantIndex: selectedVariant,
      });
    }, 400);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, mode]);

  function handleVariantSelect(idx: number) {
    setSelectedVariant(idx);
    onChange({ mode: "generated", name: name.trim(), variantIndex: idx });
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] },
    maxFiles: 1,
    onDrop: (files) => {
      const file = files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setUploadPreview(dataUrl);
        onChange({ mode: "uploaded", name: name || label, imageDataUrl: dataUrl });
      };
      reader.readAsDataURL(file);
    },
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold text-slate-800">{label}</Label>
        <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
          <button
            onClick={() => setMode("generate")}
            className={cn(
              "px-3 py-1.5 font-medium transition-colors",
              mode === "generate" ? "bg-slate-900 text-white" : "bg-white text-slate-500 hover:bg-slate-50"
            )}
          >
            Type to generate
          </button>
          <button
            onClick={() => setMode("upload")}
            className={cn(
              "px-3 py-1.5 font-medium transition-colors border-l border-slate-200",
              mode === "upload" ? "bg-slate-900 text-white" : "bg-white text-slate-500 hover:bg-slate-50"
            )}
          >
            Upload image
          </button>
        </div>
      </div>

      {mode === "generate" && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <Input
              placeholder={`Enter ${label.toLowerCase()} name...`}
              value={name}
              onChange={(e) => { setName(e.target.value); setGenerated(false); }}
            />
            {name.trim() && (
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  const v = generateAllVariants(name.trim());
                  setVariants(v);
                  setGenerated(true);
                }}
              >
                <RefreshCw size={14} /> Regenerate
              </Button>
            )}
          </div>

          {generated && variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-slate-500">Pick a style:</p>
              <div className="grid gap-2">
                {variants.map((v) => (
                  <button
                    key={v.index}
                    onClick={() => handleVariantSelect(v.index)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border-2 p-2 transition-all text-left",
                      selectedVariant === v.index
                        ? "border-slate-900 bg-slate-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    )}
                  >
                    <div className="flex-1 overflow-hidden rounded-lg bg-white border border-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={v.svgDataUrl}
                        alt={v.label}
                        className="h-12 w-full object-contain"
                        style={{ imageRendering: "crisp-edges" }}
                      />
                    </div>
                    <div className="w-28 shrink-0">
                      <p className="text-xs font-medium text-slate-700">{v.label}</p>
                    </div>
                    {selectedVariant === v.index && (
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900">
                        <Check size={11} className="text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!generated && name.trim() && (
            <p className="text-xs text-slate-400">Generating signature styles...</p>
          )}
          {!name.trim() && (
            <p className="text-xs text-slate-400">Type a name above to generate signature styles.</p>
          )}
        </div>
      )}

      {mode === "upload" && (
        <div className="space-y-3">
          <div
            {...getRootProps()}
            className={cn(
              "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-6 text-center transition-colors",
              isDragActive ? "border-slate-900 bg-slate-50" : "border-slate-300 hover:bg-slate-50"
            )}
          >
            <input {...getInputProps()} />
            <UploadCloud size={24} className="text-slate-400" />
            <p className="text-sm text-slate-600">Drop your signature image here, or click to browse</p>
            <p className="text-xs text-slate-400">PNG or JPEG, white or transparent background preferred</p>
          </div>

          {uploadPreview && (
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={uploadPreview}
                alt="Uploaded signature"
                className="mx-auto h-16 max-w-full object-contain"
              />
              <p className="mt-2 text-center text-xs text-slate-400">Uploaded signature preview</p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs text-slate-500">Signer&apos;s name (for document label)</Label>
            <Input
              placeholder="Full name of the signatory"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (uploadPreview) {
                  onChange({ mode: "uploaded", name: e.target.value, imageDataUrl: uploadPreview });
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
