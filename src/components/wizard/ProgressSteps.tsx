import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEP_LABELS = ["Overstay?", "Estate Basics", "Flight Tickets", "Presence Check", "Signatures", "Review & Generate"];

export function ProgressSteps({ currentStep }: { currentStep: number }) {
  return (
    <div className="mb-8">
      <div className="flex items-center">
        {STEP_LABELS.map((label, index) => {
          const isComplete = index < currentStep;
          const isActive = index === currentStep;
          return (
            <div key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                    isComplete && "border-slate-900 bg-slate-900 text-white",
                    isActive && !isComplete && "border-slate-900 bg-white text-slate-900",
                    !isActive && !isComplete && "border-slate-300 bg-white text-slate-400"
                  )}
                >
                  {isComplete ? <Check size={15} /> : index + 1}
                </div>
                <span
                  className={cn(
                    "whitespace-nowrap text-[11px] font-medium",
                    isActive || isComplete ? "text-slate-900" : "text-slate-400"
                  )}
                >
                  {label}
                </span>
              </div>
              {index < STEP_LABELS.length - 1 && (
                <div
                  className={cn(
                    "mx-2 mb-5 h-px flex-1",
                    isComplete ? "bg-slate-900" : "bg-slate-200"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
