"use client";

import { useWizard } from "@/store/wizardStore";
import { ProgressSteps } from "./ProgressSteps";
import { StepEstateBasics } from "./StepEstateBasics";
import { StepFlightUpload } from "./StepFlightUpload";
import { StepPresenceCalculator } from "./StepPresenceCalculator";
import { StepReview } from "./StepReview";

export function WizardShell() {
  const { step, setStep } = useWizard();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <ProgressSteps currentStep={step} />

      {step === 0 && <StepEstateBasics onNext={() => setStep(1)} />}
      {step === 1 && (
        <StepFlightUpload onNext={() => setStep(2)} onBack={() => setStep(0)} />
      )}
      {step === 2 && (
        <StepPresenceCalculator onNext={() => setStep(3)} onBack={() => setStep(1)} />
      )}
      {step === 3 && <StepReview onBack={() => setStep(2)} />}
    </div>
  );
}
