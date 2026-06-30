import {
  FlightRecord,
  OVERSTAY_THRESHOLD_DAYS,
  PresenceCalculation,
  PresenceSegment,
} from "./types";
import { daysBetween } from "./utils";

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
  targetJurisdictionLabel: string,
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

  const normalizedTarget = targetJurisdictionLabel.toLowerCase();

  for (let i = 0; i < sorted.length; i++) {
    const flight = sorted[i];
    const isEntryToTarget = flight.destination
      .toLowerCase()
      .includes(normalizedTarget.split("_")[0]); // loose match for MVP

    if (!isEntryToTarget) continue;

    const entry = flight.arrivalDate;
    // Find the next flight departing FROM the target after this entry —
    // that is treated as the exit. If none exists, presence is "ongoing"
    // and we count through today.
    const departureFlight = sorted
      .slice(i + 1)
      .find((f) => f.origin.toLowerCase().includes(normalizedTarget.split("_")[0]));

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
