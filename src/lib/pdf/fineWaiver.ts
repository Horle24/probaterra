import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { EstateBasics, JURISDICTIONS, PacketParties, PresenceCalculation } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { embedSignature } from "./embedSignature";

const MARGIN = 56;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const TEXT_COLOR = rgb(0.1, 0.1, 0.12);
const MUTED_COLOR = rgb(0.4, 0.4, 0.44);

function jurisdictionLabel(v: string) {
  return JURISDICTIONS.find((j) => j.value === v)?.label ?? v;
}

function drawParagraph(page: PDFPage, font: PDFFont, text: string, x: number, y: number, maxWidth: number, size = 10.5, lineHeight = 15.5): number {
  const words = text.split(" ");
  let line = ""; let cursorY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
      page.drawText(line, { x, y: cursorY, size, font, color: TEXT_COLOR });
      line = word; cursorY -= lineHeight;
    } else { line = test; }
  }
  if (line) { page.drawText(line, { x, y: cursorY, size, font, color: TEXT_COLOR }); cursorY -= lineHeight; }
  return cursorY;
}

export async function buildFineWaiverPetition(
  pdfDoc: PDFDocument,
  regularFont: PDFFont,
  boldFont: PDFFont,
  estate: EstateBasics,
  presence: PresenceCalculation,
  parties: PacketParties | null = null
): Promise<void> {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;
  const jLabel = jurisdictionLabel(estate.targetJurisdiction || "-");
  const daysOver = parties?.overstayDays != null
    ? parties.overstayDays
    : Math.max(0, presence.totalConsecutiveDays - presence.overstayThreshold);
  // Rough illustrative fine calculation: $50 per day over threshold
  const estimatedFine = daysOver * 50;

  page.drawText(formatDate(new Date().toISOString()), { x: MARGIN, y, size: 10, font: regularFont, color: MUTED_COLOR });
  y -= 26;

  page.drawText("The Immigration Fines & Penalties Office,", { x: MARGIN, y, size: 10.5, font: regularFont, color: TEXT_COLOR });
  y -= 16;
  page.drawText(jLabel, { x: MARGIN, y, size: 10.5, font: regularFont, color: TEXT_COLOR });
  y -= 28;

  page.drawText("FORMAL PETITION FOR WAIVER OF IMMIGRATION OVERSTAY FINES", {
    x: MARGIN, y, size: 13, font: boldFont, color: TEXT_COLOR,
  });
  y -= 26;

  const intro = `This petition is submitted by the undersigned legal representative on behalf of the estate of the late ${estate.deceasedName || "the deceased"} in respectful application for a full waiver of all immigration overstay fines and associated penalties arising from the decedent's recorded presence in ${jLabel} of ${presence.totalConsecutiveDays} days - a period exceeding the permitted threshold of ${presence.overstayThreshold} days by ${daysOver} days.`;
  y = drawParagraph(page, regularFont, intro, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 12;

  const grounds = `The petition is grounded on the following facts and circumstances, each of which we respectfully submit constitutes sufficient cause for the grant of a waiver: (1) The overstay was in no respect voluntary. The decedent's continued presence in ${jLabel} beyond the permitted period resulted entirely from a medical condition that rendered departure impossible, and which ultimately resulted in the decedent's passing on ${formatDate(estate.dateOfDeath)}. (2) At no point during the overstay period did the decedent engage in any activity contrary to the terms of entry or the immigration laws of ${jLabel}. (3) The estate, by its nature, has no further ongoing presence in the jurisdiction and poses no risk of recurring immigration non-compliance. (4) The imposition of fines in these circumstances would amount to a penalty against a deceased person's estate for circumstances wholly beyond their control - an outcome that is, with respect, inconsistent with the compassionate discretion recognised in the immigration regulations of most jurisdictions.`;
  y = drawParagraph(page, regularFont, grounds, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 12;

  // Fine estimate box
  page.drawRectangle({ x: MARGIN, y: y - 50, width: PAGE_WIDTH - MARGIN * 2, height: 58, color: rgb(0.98, 0.96, 0.91), borderColor: rgb(0.8, 0.65, 0.2), borderWidth: 1 });
  page.drawText("ESTIMATED FINE SUBJECT TO WAIVER (ILLUSTRATIVE):", { x: MARGIN + 12, y: y - 18, size: 9, font: boldFont, color: rgb(0.5, 0.35, 0.05) });
  page.drawText(`${daysOver} days x USD $50/day = USD $${estimatedFine.toLocaleString()} (estimate - actual figure set by authority)`, {
    x: MARGIN + 12, y: y - 36, size: 9.5, font: regularFont, color: rgb(0.3, 0.2, 0.0),
  });
  y -= 72;

  const prayer = `We therefore respectfully pray that Your Honour / this Office grant a full and unconditional waiver of all fines, penalties, and surcharges arising from the overstay recorded against the name of ${estate.deceasedName || "the deceased"} in your immigration records. We further request that the relevant record be marked as administratively cleared and that written confirmation of this waiver be issued to the filing counsel named below, for inclusion in the probate file.`;
  y = drawParagraph(page, regularFont, prayer, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 24;

  page.drawText("Respectfully petitioned by:", { x: MARGIN, y, size: 10, font: regularFont, color: MUTED_COLOR });
  y -= 20;

  // Signature A — same lawyer signature as Affidavit and Mitigation Letter (per spec)
  if (parties?.lawyerSignature) {
    y = await embedSignature(pdfDoc, page, boldFont, parties.lawyerSignature, MARGIN, y, 240, 60);
  } else {
    const fallbackName = estate.filingLawyerName || "Filing Counsel";
    page.drawText(fallbackName, { x: MARGIN + 2, y: y - 22, size: 20, font: boldFont, color: rgb(0.08, 0.08, 0.55), opacity: 0.9 });
    page.drawLine({ start: { x: MARGIN, y: y - 28 }, end: { x: MARGIN + 180, y: y - 28 }, thickness: 1.2, color: rgb(0.08, 0.08, 0.55), opacity: 0.7 });
    y -= 42;
  }

  y -= 6;
  const lawyerName = parties?.lawyerSignature?.name || estate.filingLawyerName || "Filing Counsel";
  const lawyerFirm = estate.filingLawyerFirm || "Probaterra Automated Legal Services";
  page.drawText(lawyerName, { x: MARGIN, y, size: 10, font: boldFont, color: TEXT_COLOR });
  y -= 14;
  page.drawText(lawyerFirm, { x: MARGIN, y, size: 10, font: regularFont, color: TEXT_COLOR });

  page.drawText("Probaterra . Document 6 of packet . Fine Waiver Petition", {
    x: MARGIN, y: 36, size: 8, font: regularFont, color: rgb(0.55, 0.55, 0.58),
  });
}
