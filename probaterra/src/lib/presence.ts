import {
  FlightRecord,
  OVERSTAY_THRESHOLD_DAYS,
  PresenceCalculation,
  PresenceSegment,
} from "./types";
import { daysBetween } from "./utils";
import { locationInJurisdiction } from "./jurisdictions";

/**
 * Calculates total consecutive days spent in the target country based on
 * arrival/departure flight pairs, then flags an overstay if the total
 * meets or exceeds the threshold (default 90 days — used by most visa-free
 * and short-stay regimes as the trigger point).
 *
 * MVP simplification: we treat every flight whose destination matches the
 * target jurisdiction as an "entry" and the next flight departing from it
 * as the corresponding "exit." Multiple entry/exit pairs are summed.
 */
export function calculatePresence(
  flights: FlightRecord[],
  targetJurisdiction: string,
  thresholdDays: number = OVERSTAY_THRESHOLD_DAYS
): PresenceCalculation {
  if (flights.length === 0) {
    return {
      totalConsecutiveDays: 0,
      overstayDetected: false,
      overstayThreshold: thresholdDays,
      entryDate: null,
      exitDate: null,
      segments: [],
    };
  }

  // Sort chronologically by arrival date.
  const sorted = [...flights].sort(
    (a, b) => new Date(a.arrivalDate).getTime() - new Date(b.arrivalDate).getTime()
  );

  const segments: PresenceSegment[] = [];
  let totalDays = 0;

  for (let i = 0; i < sorted.length; i++) {
    const flight = sorted[i];
    // Match by IATA airport code via the jurisdiction registry
    const isEntryToTarget = locationInJurisdiction(flight.destination, targetJurisdiction);

    if (!isEntryToTarget) continue;

    const entry = flight.arrivalDate;
    // Find the next flight departing FROM the target after this entry —
    // that is treated as the exit. If none exists, presence is "ongoing"
    // and we count through today.
    const departureFlight = sorted
      .slice(i + 1)
      .find((f) => locationInJurisdiction(f.origin, targetJurisdiction));

    const exit = departureFlight ? departureFlight.departureDate : new Date().toISOString();
    const segmentDays = daysBetween(entry, exit);

    segments.push({
      flightId: flight.id,
      start: entry,
      end: exit,
      days: segmentDays,
    });

    totalDays += segmentDays;
  }

  const overstayDetected = totalDays >= thresholdDays;

  return {
    totalConsecutiveDays: totalDays,
    overstayDetected,
    overstayThreshold: thresholdDays,
    entryDate: segments[0]?.start ?? null,
    exitDate: segments[segments.length - 1]?.end ?? null,
    segments,
  };
}
