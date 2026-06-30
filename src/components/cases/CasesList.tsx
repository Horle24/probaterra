"use client";

import Link from "next/link";
import { SavedCase, JURISDICTIONS } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { FileX, ArrowRight, AlertTriangle } from "lucide-react";

function jurisdictionLabel(value: string): string {
  return JURISDICTIONS.find((j) => j.value === value)?.label ?? (value || "—");
}

function statusVariant(status: SavedCase["status"]): "default" | "warning" | "success" {
  if (status === "finalized") return "success";
  if (status === "previewed") return "warning";
  return "default";
}

function statusLabel(status: SavedCase["status"]): string {
  if (status === "finalized") return "Finalized & Downloaded";
  if (status === "previewed") return "Preview Generated";
  return "Draft";
}

export function CasesList({ initialCases }: { initialCases: SavedCase[] }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-slate-900">My Cases</h1>
          <p className="mt-1 text-sm text-slate-500">
            Every case you&apos;ve started or completed is saved here.
          </p>
        </div>
        <Link href="/wizard">
          <Button size="lg">New Case</Button>
        </Link>
      </div>

      {initialCases.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <FileX size={32} className="text-slate-300" />
            <p className="text-sm text-slate-500">
              You haven&apos;t started any cases yet.
            </p>
            <Link href="/wizard">
              <Button>Start your first case</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {initialCases.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-slate-900">
                      {c.estate.deceasedName || "Untitled case"}
                    </p>
                    <Badge variant={statusVariant(c.status)}>{statusLabel(c.status)}</Badge>
                    {c.presence?.overstayDetected && (
                      <Badge variant="danger" className="flex items-center gap-1">
                        <AlertTriangle size={11} /> Overstay
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {jurisdictionLabel(c.estate.targetJurisdiction)} · {c.flights.length} flight
                    {c.flights.length !== 1 ? "s" : ""} · Updated {formatDate(c.updatedAt)}
                  </p>
                </div>

                <Link href={`/wizard?resume=${c.id}`}>
                  <Button variant="outline" size="sm">
                    Open <ArrowRight size={14} />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
