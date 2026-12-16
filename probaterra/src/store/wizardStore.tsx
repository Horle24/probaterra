"use client";

import * as React from "react";
import { EstateBasics, FlightRecord, IntakeData, OverstayChoice, PacketParties, PresenceCalculation, SavedCase } from "@/lib/types";
import { calculatePresence } from "@/lib/presence";

const EMPTY_ESTATE: EstateBasics = {
  deceasedName: "",
  dateOfDeath: "",
  countryOfDomicile: "",
  targetJurisdiction: "",
  caseReference: "",
  filingLawyerName: "",
  filingLawyerFirm: "",
};

interface WizardContextValue {
  step: number;
  setStep: (step: number) => void;
  caseId: string | null;
  setCaseId: (id: string | null) => void;
  overstayChoice: OverstayChoice;
  setOverstayChoice: (choice: OverstayChoice) => void;
  estate: EstateBasics;
  updateEstate: (patch: Partial<EstateBasics>) => void;
  flights: FlightRecord[];
  addFlight: (flight: FlightRecord) => void;
  removeFlight: (id: string) => void;
  presence: PresenceCalculation | null;
  recalculatePresence: () => void;
  parties: PacketParties | null;
  setParties: (parties: PacketParties) => void;
  getIntakeData: () => IntakeData;
  loadCase: (savedCase: SavedCase) => void;
  reset: () => void;
}

const WizardContext = React.createContext<WizardContextValue | null>(null);

export function WizardProvider({
  children,
  initialCase,
}: {
  children: React.ReactNode;
  initialCase?: SavedCase;
}) {
  const [step, setStep] = React.useState(initialCase ? 5 : 0);
  const [caseId, setCaseId] = React.useState<string | null>(initialCase?.id ?? null);
  const [overstayChoice, setOverstayChoice] = React.useState<OverstayChoice>(initialCase?.overstayChoice ?? null);
  const [estate, setEstate] = React.useState<EstateBasics>(initialCase?.estate ?? EMPTY_ESTATE);
  const [flights, setFlights] = React.useState<FlightRecord[]>(initialCase?.flights ?? []);
  const [presence, setPresence] = React.useState<PresenceCalculation | null>(
    initialCase?.presence ?? null
  );
  const [parties, setParties] = React.useState<PacketParties | null>(
    initialCase?.parties ?? null
  );

  const updateEstate = React.useCallback((patch: Partial<EstateBasics>) => {
    setEstate((prev) => ({ ...prev, ...patch }));
  }, []);

  const addFlight = React.useCallback((flight: FlightRecord) => {
    setFlights((prev) => [...prev, flight]);
  }, []);

  const removeFlight = React.useCallback((id: string) => {
    setFlights((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const recalculatePresence = React.useCallback(() => {
    setPresence(calculatePresence(flights, estate.targetJurisdiction || ""));
  }, [flights, estate.targetJurisdiction]);

  const getIntakeData = React.useCallback((): IntakeData => {
    return { estate, flights, presence, overstayChoice, parties };
  }, [estate, flights, presence, overstayChoice, parties]);

  const loadCase = React.useCallback((savedCase: SavedCase) => {
    setCaseId(savedCase.id);
    setOverstayChoice(savedCase.overstayChoice ?? null);
    setEstate(savedCase.estate);
    setFlights(savedCase.flights);
    setPresence(savedCase.presence);
    setParties(savedCase.parties ?? null);
    setStep(5); // jump to Review
  }, []);

  const reset = React.useCallback(() => {
    setStep(0);
    setCaseId(null);
    setOverstayChoice(null);
    setEstate(EMPTY_ESTATE);
    setFlights([]);
    setPresence(null);
    setParties(null);
  }, []);

  const value: WizardContextValue = {
    step,
    setStep,
    caseId,
    setCaseId,
    overstayChoice,
    setOverstayChoice,
    estate,
    updateEstate,
    flights,
    addFlight,
    removeFlight,
    presence,
    recalculatePresence,
    parties,
    setParties,
    getIntakeData,
    loadCase,
    reset,
  };

  return <WizardContext.Provider value={value}>{children}</WizardContext.Provider>;
}

export function useWizard(): WizardContextValue {
  const ctx = React.useContext(WizardContext);
  if (!ctx) throw new Error("useWizard must be used within a WizardProvider");
  return ctx;
}
