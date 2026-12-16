"use client";

import { useWizard } from "@/store/wizardStore";
import { ProgressSteps } from "./ProgressSteps";
import { StepOverstayChoice } from "./StepOverstayChoice";
import { StepEstateBasics } from "./StepEstateBasics";
import { StepFlightUpload } from "./StepFlightUpload";
import { StepPresenceCalculator } from "./StepPresenceCalculator";
import { StepParties } from "./StepParties";
import { StepReview } from "./StepReview";

export function WizardShell() {
  const { step, setStep } = useWizard();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <ProgressSteps currentStep={step} />

      {step === 0 && <StepOverstayChoice onNext={() => setStep(1)} />}
      {step === 1 && <StepEstateBasics onNext={() => setStep(2)} onBack={() => setStep(0)} />}
      {step === 2 && <StepFlightUpload onNext={() => setStep(3)} onBack={() => setStep(1)} />}
      {step === 3 && <StepPresenceCalculator onNext={() => setStep(4)} onBack={() => setStep(2)} />}
      {step === 4 && <StepParties onNext={() => setStep(5)} onBack={() => setStep(3)} />}
      {step === 5 && <StepReview onBack={() => setStep(4)} />}
    </div>
  );
}
