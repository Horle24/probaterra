// Shared domain types for Probaterra.
// Keeping these in one file makes it easy to see the full data shape
// that flows from the intake wizard through to PDF generation.

export type Jurisdiction =
  | "united_states"
  | "united_kingdom"
  | "canada"
  | "nigeria"
  | "ireland"
  | "south_africa";

export const JURISDICTIONS: { value: Jurisdiction; label: string }[] = [
  { value: "united_states", label: "United States" },
  { value: "united_kingdom", label: "United Kingdom" },
  { value: "canada", label: "Canada" },
  { value: "nigeria", label: "Nigeria" },
  { value: "ireland", label: "Ireland" },
  { value: "south_africa", label: "South Africa" },
];

/** Step 1 — Estate Basics */
export interface EstateBasics {
  deceasedName: string;
  dateOfDeath: string; // ISO date string, e.g. "2026-03-14"
  countryOfDomicile: string;
  targetJurisdiction: Jurisdiction | "";
  caseReference?: string;
  filingLawyerName?: string;
  filingLawyerFirm?: string;
}

/** A single flight ticket, either uploaded+OCR'd or added manually */
export interface FlightRecord {
  id: string;
  fileName: string;
  airline: string;
  departureDate: string; // ISO date
  arrivalDate: string; // ISO date
  origin: string;
  destination: string;
  confidence: number; // 0-1, mock OCR confidence score
  source: "ocr" | "manual";
}

/** Step 3 — Output of the presence calculator */
export interface PresenceCalculation {
  totalConsecutiveDays: number;
  overstayDetected: boolean;
  overstayThreshold: number; // default 90
  entryDate: string | null;
  exitDate: string | null;
  segments: PresenceSegment[];
}

export interface PresenceSegment {
  flightId: string;
  start: string;
  end: string;
  days: number;
}

/** Whether the user declared an overstay at wizard start */
export type OverstayChoice = "yes" | "no" | null;

/**
 * A signature can be either:
 * - "generated": the user typed a name, picked one of the SVG cursive variants
 * - "uploaded": the user uploaded an image (stored as base64 data URL)
 */
export interface SignatureData {
  mode: "generated" | "uploaded";
  name: string;             // The signer's name (always required)
  variantIndex?: number;    // Which generated cursive variant was chosen (0-4)
  imageDataUrl?: string;    // base64 data URL for uploaded signature image
}

/** Insurance company details for the Cover Letter */
export interface InsuranceDetails {
  companyName: string;
  companyAddress?: string;
  headName: string;         // Head of insurance / signatory name
  signature: SignatureData;
}

/** Embassy consular officer details */
export interface EmbassyOfficerDetails {
  officerName: string;
  officerTitle: string;     // e.g. "Senior Consular Officer"
  signature: SignatureData;
}

/** All party/signature details collected in the new wizard step */
export interface PacketParties {
  lawyerSignature: SignatureData;          // Affidavit + Immigration docs (5 & 6)
  insurance: InsuranceDetails;             // Cover Letter
  embassy: EmbassyOfficerDetails;          // Embassy Clearance Letter
  overstayDays?: number;                   // Exact days input by user (overstay path)
}

/** Full intake payload assembled across all wizard steps */
export interface IntakeData {
  estate: EstateBasics;
  flights: FlightRecord[];
  presence: PresenceCalculation | null;
  overstayChoice: OverstayChoice;
  parties: PacketParties | null;          // Collected in Step 4 (Signatures & Parties)
}

export type DocumentId =
  | "cover_letter"
  | "affidavit"
  | "timeline"
  | "embassy_clearance"
  | "mitigation"
  | "fine_waiver";

/** Document packet metadata returned by the generation API */
export interface GeneratedPacket {
  packetId: string;
  generatedAt: string;
  watermarked: boolean;
  documents: {
    id: DocumentId;
    title: string;
    included: boolean;
  }[];
  pdfBase64: string; // base64-encoded PDF bytes
}

export interface CheckoutSession {
  sessionId: string;
  status: "requires_payment" | "paid";
  amount: number; // in smallest currency unit (cents)
  currency: string;
  tokens: number;
}

export const OVERSTAY_THRESHOLD_DAYS = 90;
export const TOKEN_PRICE_USD = 1900; // $19.00, mock price for one download token

/** A registered lawyer/firm user account */
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  firm?: string;
  createdAt: string;
}

/** Public-safe user shape (never includes passwordHash) */
export type PublicUser = Omit<User, "passwordHash">;

/** A saved case — one completed (or in-progress) intake tied to a user */
export interface SavedCase {
  id: string;
  userId: string;
  estate: EstateBasics;
  flights: FlightRecord[];
  presence: PresenceCalculation | null;
  overstayChoice: OverstayChoice;
  parties: PacketParties | null;
  status: "draft" | "previewed" | "finalized";
  lastPacket?: {
    packetId: string;
    watermarked: boolean;
    generatedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}
