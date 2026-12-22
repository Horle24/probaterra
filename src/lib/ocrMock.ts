import { FlightRecord } from "./types";
import { generateId } from "./utils";

/**
 * MOCK OCR ENGINE
 * -----------------------------------------------------------------------
 * In production this module would call Tesseract.js (client-side) or the
 * Google Cloud Vision API (server-side) against the uploaded ticket image
 * or PDF, then run the recognized text through a flight-itinerary parser
 * (regex or a small LLM prompt) to pull out structured fields.
 *
 * For the MVP we simulate that pipeline deterministically: given a file
 * name, we derive a believable-but-fake itinerary so the rest of the app
 * (presence calculator, PDF generation) has real data to work with,
 * without requiring API keys or a Vision/OCR model at demo time.
 *
 * Swapping in the real engine later means only replacing the body of
 * `extractFlightDataMock` — every caller already works against the
 * `FlightRecord` shape.
 */

const AIRLINES = [
  "British Airways",
  "Delta Air Lines",
  "Emirates",
  "Air Canada",
  "Lufthansa",
  "Qatar Airways",
  "United Airlines",
  "Virgin Atlantic",
];

const ROUTE_PAIRS: { origin: string; destination: string }[] = [
  { origin: "Lagos (LOS)", destination: "London Heathrow (LHR)" },
  { origin: "London Heathrow (LHR)", destination: "Lagos (LOS)" },
  { origin: "New York JFK (JFK)", destination: "Toronto Pearson (YYZ)" },
  { origin: "Dublin (DUB)", destination: "New York JFK (JFK)" },
  { origin: "Johannesburg (JNB)", destination: "London Heathrow (LHR)" },
];

function seededIndex(seed: string, mod: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % mod;
}

function seededDateOffset(seed: string, baseDate: Date, maxOffsetDays: number): Date {
  const offset = seededIndex(seed, maxOffsetDays);
  const d = new Date(baseDate);
  d.setDate(d.getDate() + offset);
  return d;
}


/**
 * When the lawyer has already chosen a target jurisdiction, make the mock
 * ticket an inbound flight to that country so the demo flow produces
 * coherent presence data (a real OCR would read this from the ticket).
 * Only airports with known coordinates are used, so the arrival time is
 * still calculated from real distance.
 */
function inboundRouteFor(
  seed: string,
  targetJurisdiction?: string
): { origin: string; destination: string } | null {
  if (!targetJurisdiction) return null;
  const def = getJurisdiction(targetJurisdiction);
  if (!def) return null;

  const known = def.airports.filter((code) => AIRPORTS[code]);
  if (known.length === 0) return null;

  const destCode = known[seededIndex(seed + "dest", known.length)];
  // Fly in from Lagos, unless the target country is Nigeria itself.
  const originCode = def.airports.includes("LOS") ? "LHR" : "LOS";

  const fmt = (code: string) => `${AIRPORTS[code].city} (${code})`;
  return { origin: fmt(originCode), destination: fmt(destCode) };
}

export interface OcrExtractionResult {
  flight: FlightRecord;
  rawTextPreview: string;
  warnings: string[];
}

import { calculateArrivalDate, AIRPORTS } from "./flightDistance";
import { getJurisdiction } from "./jurisdictions";

/**
 * Simulates OCR + parsing for one uploaded file.
 * `fileName` and `fileSizeBytes` are used purely as a seed so repeated
 * uploads of "the same" file produce consistent mock results.
 * Arrival date is now calculated from real great-circle distance between
 * the origin and destination airports.
 */
export function extractFlightDataMock(
  fileName: string,
  fileSizeBytes: number,
  anchorDate: Date = new Date(),
  targetJurisdiction?: string
): OcrExtractionResult {
  const seed = `${fileName}-${fileSizeBytes}`;
  const airline = AIRLINES[seededIndex(seed, AIRLINES.length)];
  const route =
    inboundRouteFor(seed, targetJurisdiction) ??
    ROUTE_PAIRS[seededIndex(seed + "route", ROUTE_PAIRS.length)];

  // Push the "ticket" somewhere in the recent past relative to anchor date
  const departure = seededDateOffset(seed + "dep", new Date(anchorDate.getTime() - 1000 * 60 * 60 * 24 * 150), 90);

  // Calculate arrival based on real great-circle distance between airports
  const arrivalIso = calculateArrivalDate(
    departure.toISOString(),
    route.origin,
    route.destination
  );

  const confidence = 0.82 + (seededIndex(seed + "conf", 16) / 100);

  const flight: FlightRecord = {
    id: generateId("flight"),
    fileName,
    airline,
    departureDate: departure.toISOString(),
    arrivalDate: arrivalIso,
    origin: route.origin,
    destination: route.destination,
    confidence: Math.min(0.99, Number(confidence.toFixed(2))),
    source: "ocr",
  };

  const warnings: string[] = [];
  if (flight.confidence < 0.9) {
    warnings.push(
      "Low OCR confidence on one or more fields — please verify dates against the original ticket before filing."
    );
  }

  return {
    flight,
    rawTextPreview: `${airline.toUpperCase()} E-TICKET\nFROM: ${route.origin}\nTO: ${route.destination}\nDEPART: ${departure.toDateString()}\n(mock OCR text — replace with real Tesseract.js / Vision API output)`,
    warnings,
  };
}
