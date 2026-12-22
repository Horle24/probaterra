import { OVERSTAY_THRESHOLD_DAYS, PacketParties, PresenceCalculation } from "@/lib/types";

/**
 * Single source of truth for the stay-length numbers used across the
 * packet (cover letter, embassy letter, mitigation letter, fine waiver),
 * so the documents can never contradict each other.
 *
 * `parties.overstayDays` is the number the lawyer types in: days BEYOND
 * the permitted period (not total days present). So when it is declared
 * on the overstay track:
 *     totalDays = threshold + overstayDays
 *     daysOver  = overstayDays
 * Otherwise we fall back to what the flight data calculated. The declared
 * value is ignored when the packet is not on the overstay track, so a
 * stale value from an earlier choice cannot leak into a clean packet.
 */
export function resolveStay(
  presence: PresenceCalculation | null,
  parties: PacketParties | null,
  overstayActive: boolean
): { threshold: number; totalDays: number; daysOver: number } {
  const threshold = presence?.overstayThreshold ?? OVERSTAY_THRESHOLD_DAYS;
  const declared = parties?.overstayDays;

  if (overstayActive && declared != null && declared > 0) {
    return { threshold, totalDays: threshold + declared, daysOver: declared };
  }

  const totalDays = presence?.totalConsecutiveDays ?? 0;
  return { threshold, totalDays, daysOver: Math.max(0, totalDays - threshold) };
}
