import { PDFDocument, PDFFont, rgb } from "pdf-lib";
import { FlightRecord, PresenceCalculation } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const MARGIN = 56;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;

/**
 * Builds the "Chronological Travel Timeline Schedule" — a table mapping
 * the extracted flight data to prove physical presence, plus a summary
 * of the presence calculation (total days, overstay flag).
 */
export async function buildTravelTimelinePage(
  pdfDoc: PDFDocument,
  regularFont: PDFFont,
  boldFont: PDFFont,
  flights: FlightRecord[],
  presence: PresenceCalculation | null
): Promise<void> {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  page.drawText("CHRONOLOGICAL TRAVEL TIMELINE SCHEDULE", {
    x: MARGIN,
    y,
    size: 18,
    font: boldFont,
    color: rgb(0.1, 0.1, 0.12),
  });
  y -= 22;
  page.drawText("Reconstructed from submitted flight tickets, for proof of physical presence.", {
    x: MARGIN,
    y,
    size: 10,
    font: regularFont,
    color: rgb(0.4, 0.4, 0.44),
  });
  y -= 26;

  // Table header
  const colX = {
    date: MARGIN,
    airline: MARGIN + 90,
    route: MARGIN + 220,
    type: MARGIN + 420,
  };

  page.drawRectangle({
    x: MARGIN,
    y: y - 6,
    width: PAGE_WIDTH - MARGIN * 2,
    height: 22,
    color: rgb(0.93, 0.93, 0.96),
  });

  const headerY = y;
  page.drawText("DATE", { x: colX.date + 4, y: headerY, size: 9, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("AIRLINE", { x: colX.airline, y: headerY, size: 9, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("ROUTE", { x: colX.route, y: headerY, size: 9, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("LEG", { x: colX.type, y: headerY, size: 9, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  y -= 28;

  const sorted = [...flights].sort(
    (a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime()
  );

  if (sorted.length === 0) {
    page.drawText("No flight records were submitted for this case.", {
      x: MARGIN,
      y,
      size: 10,
      font: regularFont,
      color: rgb(0.5, 0.5, 0.54),
    });
    y -= 20;
  }

  for (const flight of sorted) {
    page.drawText(formatDate(flight.departureDate), {
      x: colX.date + 4,
      y,
      size: 9.5,
      font: regularFont,
      color: rgb(0.15, 0.15, 0.17),
    });
    page.drawText(flight.airline, {
      x: colX.airline,
      y,
      size: 9.5,
      font: regularFont,
      color: rgb(0.15, 0.15, 0.17),
    });
    const route = `${flight.origin} -> ${flight.destination}`;
    page.drawText(route.length > 38 ? route.slice(0, 38) + "…" : route, {
      x: colX.route,
      y,
      size: 9.5,
      font: regularFont,
      color: rgb(0.15, 0.15, 0.17),
    });
    page.drawText("Departure", {
      x: colX.type,
      y,
      size: 9.5,
      font: regularFont,
      color: rgb(0.15, 0.15, 0.17),
    });
    y -= 18;

    page.drawText(formatDate(flight.arrivalDate), {
      x: colX.date + 4,
      y,
      size: 9.5,
      font: regularFont,
      color: rgb(0.4, 0.4, 0.44),
    });
    page.drawText("—", { x: colX.airline, y, size: 9.5, font: regularFont, color: rgb(0.6, 0.6, 0.63) });
    page.drawText("Arrival", { x: colX.type, y, size: 9.5, font: regularFont, color: rgb(0.4, 0.4, 0.44) });
    y -= 22;

    page.drawLine({
      start: { x: MARGIN, y: y + 6 },
      end: { x: PAGE_WIDTH - MARGIN, y: y + 6 },
      thickness: 0.5,
      color: rgb(0.9, 0.9, 0.92),
    });
  }

  y -= 16;

  // Presence summary box
  if (presence) {
    const boxHeight = 96;
    page.drawRectangle({
      x: MARGIN,
      y: y - boxHeight,
      width: PAGE_WIDTH - MARGIN * 2,
      height: boxHeight,
      color: presence.overstayDetected ? rgb(0.99, 0.93, 0.92) : rgb(0.92, 0.96, 0.93),
      borderColor: presence.overstayDetected ? rgb(0.8, 0.3, 0.25) : rgb(0.3, 0.55, 0.35),
      borderWidth: 1,
    });

    page.drawText("PRESENCE CALCULATION SUMMARY", {
      x: MARGIN + 14,
      y: y - 20,
      size: 10,
      font: boldFont,
      color: rgb(0.2, 0.2, 0.22),
    });

    page.drawText(`Total consecutive days in target jurisdiction: ${presence.totalConsecutiveDays}`, {
      x: MARGIN + 14,
      y: y - 38,
      size: 10,
      font: regularFont,
      color: rgb(0.2, 0.2, 0.22),
    });

    page.drawText(`Overstay threshold: ${presence.overstayThreshold} days`, {
      x: MARGIN + 14,
      y: y - 54,
      size: 10,
      font: regularFont,
      color: rgb(0.2, 0.2, 0.22),
    });

    const flagText = presence.overstayDetected
      ? "FLAG: Overstay Detected — Mitigation Document Required (see Document 3)."
      : "No overstay flag triggered. Mitigation letter not required for this case.";

    page.drawText(flagText, {
      x: MARGIN + 14,
      y: y - 76,
      size: 10,
      font: boldFont,
      color: presence.overstayDetected ? rgb(0.7, 0.18, 0.14) : rgb(0.2, 0.45, 0.25),
    });
  }

  page.drawText("Probaterra · Document 2 of 3 · Chronological Travel Timeline Schedule", {
    x: MARGIN,
    y: 36,
    size: 8,
    font: regularFont,
    color: rgb(0.55, 0.55, 0.58),
  });
}
