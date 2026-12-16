import { PDFDocument, PDFFont, rgb } from "pdf-lib";
import { FlightRecord, PresenceCalculation } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { routeSummary } from "@/lib/flightDistance";

const MARGIN = 56;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;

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
    x: MARGIN, y, size: 18, font: boldFont, color: rgb(0.1, 0.1, 0.12),
  });
  y -= 22;
  page.drawText("Reconstructed from submitted flight tickets . Arrival times calculated from great-circle distance.", {
    x: MARGIN, y, size: 9.5, font: regularFont, color: rgb(0.4, 0.4, 0.44),
  });
  y -= 26;

  // Narrower columns to fit distance column
  const colX = {
    date: MARGIN,
    airline: MARGIN + 80,
    route: MARGIN + 195,
    dist: MARGIN + 370,
    dur: MARGIN + 430,
    leg: MARGIN + 480,
  };

  page.drawRectangle({ x: MARGIN, y: y - 6, width: PAGE_WIDTH - MARGIN * 2, height: 22, color: rgb(0.93, 0.93, 0.96) });
  const hY = y;
  page.drawText("DATE",    { x: colX.date + 4, y: hY, size: 8, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("AIRLINE", { x: colX.airline,  y: hY, size: 8, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("ROUTE",   { x: colX.route,    y: hY, size: 8, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("KM",      { x: colX.dist,     y: hY, size: 8, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("FLIGHT",  { x: colX.dur,      y: hY, size: 8, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  page.drawText("LEG",     { x: colX.leg,      y: hY, size: 8, font: boldFont, color: rgb(0.3, 0.3, 0.34) });
  y -= 28;

  const sorted = [...flights].sort(
    (a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime()
  );

  if (sorted.length === 0) {
    page.drawText("No flight records were submitted for this case.", {
      x: MARGIN, y, size: 10, font: regularFont, color: rgb(0.5, 0.5, 0.54),
    });
    y -= 20;
  }

  for (const flight of sorted) {
    const summary = routeSummary(flight.origin, flight.destination);
    const distText = summary.distanceKm ? `${summary.distanceKm.toLocaleString()}` : "-";
    const route = `${flight.origin} -> ${flight.destination}`;
    const routeShort = route.length > 30 ? route.slice(0, 30) + "..." : route;

    page.drawText(formatDate(flight.departureDate), { x: colX.date + 4, y, size: 8.5, font: regularFont, color: rgb(0.15, 0.15, 0.17) });
    page.drawText(flight.airline.length > 14 ? flight.airline.slice(0, 14) + "..." : flight.airline, { x: colX.airline, y, size: 8.5, font: regularFont, color: rgb(0.15, 0.15, 0.17) });
    page.drawText(routeShort, { x: colX.route, y, size: 8, font: regularFont, color: rgb(0.15, 0.15, 0.17) });
    page.drawText(distText, { x: colX.dist, y, size: 8, font: regularFont, color: rgb(0.15, 0.15, 0.17) });
    page.drawText(summary.durationDisplay, { x: colX.dur, y, size: 8, font: regularFont, color: rgb(0.3, 0.3, 0.34) });
    page.drawText("Depart", { x: colX.leg, y, size: 8, font: regularFont, color: rgb(0.15, 0.15, 0.17) });
    y -= 16;

    page.drawText(formatDate(flight.arrivalDate), { x: colX.date + 4, y, size: 8, font: regularFont, color: rgb(0.4, 0.4, 0.44) });
    page.drawText("-", { x: colX.airline, y, size: 8, font: regularFont, color: rgb(0.6, 0.6, 0.63) });
    page.drawText("Arrive", { x: colX.leg, y, size: 8, font: regularFont, color: rgb(0.4, 0.4, 0.44) });
    y -= 20;

    page.drawLine({ start: { x: MARGIN, y: y + 6 }, end: { x: PAGE_WIDTH - MARGIN, y: y + 6 }, thickness: 0.4, color: rgb(0.9, 0.9, 0.92) });
  }

  y -= 16;

  if (presence) {
    const boxHeight = 96;
    page.drawRectangle({
      x: MARGIN, y: y - boxHeight, width: PAGE_WIDTH - MARGIN * 2, height: boxHeight,
      color: presence.overstayDetected ? rgb(0.99, 0.93, 0.92) : rgb(0.92, 0.96, 0.93),
      borderColor: presence.overstayDetected ? rgb(0.8, 0.3, 0.25) : rgb(0.3, 0.55, 0.35),
      borderWidth: 1,
    });
    page.drawText("PRESENCE CALCULATION SUMMARY", { x: MARGIN + 14, y: y - 20, size: 10, font: boldFont, color: rgb(0.2, 0.2, 0.22) });
    page.drawText(`Total consecutive days in target jurisdiction: ${presence.totalConsecutiveDays}`, { x: MARGIN + 14, y: y - 38, size: 10, font: regularFont, color: rgb(0.2, 0.2, 0.22) });
    page.drawText(`Overstay threshold: ${presence.overstayThreshold} days`, { x: MARGIN + 14, y: y - 54, size: 10, font: regularFont, color: rgb(0.2, 0.2, 0.22) });
    const flagText = presence.overstayDetected
      ? "FLAG: Overstay Detected - Mitigation Document Required (see Documents 5 & 6)."
      : "No overstay flag triggered. Mitigation and Fine Waiver documents omitted.";
    page.drawText(flagText, { x: MARGIN + 14, y: y - 76, size: 10, font: boldFont, color: presence.overstayDetected ? rgb(0.7, 0.18, 0.14) : rgb(0.2, 0.45, 0.25) });
  }

  page.drawText("Probaterra . Document 3 of packet . Chronological Travel Timeline Schedule", {
    x: MARGIN, y: 36, size: 8, font: regularFont, color: rgb(0.55, 0.55, 0.58),
  });
}
