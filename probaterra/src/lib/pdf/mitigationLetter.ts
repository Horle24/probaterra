import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { EstateBasics, JURISDICTIONS, PacketParties, PresenceCalculation } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { embedSignature } from "./embedSignature";
import { resolveStay } from "./stay";

const MARGIN = 56;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;

function jurisdictionLabel(value: string): string {
  return JURISDICTIONS.find((j) => j.value === value)?.label ?? value;
}

function drawParagraph(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  size = 10.5,
  lineHeight = 15.5
): number {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    const width = font.widthOfTextAtSize(testLine, size);
    if (width > maxWidth && line) {
      page.drawText(line, { x, y: cursorY, size, font, color: rgb(0.15, 0.15, 0.17) });
      line = word;
      cursorY -= lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    page.drawText(line, { x, y: cursorY, size, font, color: rgb(0.15, 0.15, 0.17) });
    cursorY -= lineHeight;
  }
  return cursorY;
}

/**
 * Builds the "Overstay Penalty Mitigation Letter" - only included in the
 * packet when the presence calculator flags an overstay (>= threshold
 * days). Formal petition addressed to immigration authorities explaining
 * the overstay was due to the decedent's illness/passing and requesting
 * a waiver of associated estate fines.
 */
export async function buildMitigationLetterPage(
  pdfDoc: PDFDocument,
  regularFont: PDFFont,
  boldFont: PDFFont,
  estate: EstateBasics,
  presence: PresenceCalculation,
  parties: PacketParties | null = null
): Promise<void> {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  page.drawText(formatDate(new Date().toISOString()), {
    x: MARGIN,
    y,
    size: 10,
    font: regularFont,
    color: rgb(0.4, 0.4, 0.44),
  });
  y -= 28;

  page.drawText("To the Immigration & Visa Compliance Authority,", {
    x: MARGIN,
    y,
    size: 11,
    font: regularFont,
    color: rgb(0.15, 0.15, 0.17),
  });
  y -= 18;
  page.drawText(jurisdictionLabel(estate.targetJurisdiction || "-"), {
    x: MARGIN,
    y,
    size: 11,
    font: regularFont,
    color: rgb(0.15, 0.15, 0.17),
  });
  y -= 30;

  page.drawText("RE: PETITION FOR WAIVER OF OVERSTAY PENALTY - ESTATE MATTER", {
    x: MARGIN,
    y,
    size: 13,
    font: boldFont,
    color: rgb(0.1, 0.1, 0.12),
  });
  y -= 26;

  const reportedDays = resolveStay(presence, parties, true).totalDays;

  const intro = `This letter is submitted on behalf of the estate of ${
    estate.deceasedName || "the deceased"
  } ("the Decedent") in connection with a recorded period of physical presence in ${jurisdictionLabel(
    estate.targetJurisdiction || "the jurisdiction"
  )} that exceeded the standard ${
    presence.overstayThreshold
  }-day threshold, totaling ${reportedDays} consecutive days as documented in the accompanying Chronological Travel Timeline Schedule (Document 2 of this packet).`;

  y = drawParagraph(page, regularFont, intro, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 12;

  const explanation = `The extended stay arose directly from the Decedent's declining health and subsequent passing on ${formatDate(
    estate.dateOfDeath
  )}. The Decedent's presence beyond the permitted period was not voluntary or for purposes inconsistent with the original basis of entry; it was compelled by medical necessity and, ultimately, end-of-life circumstances entirely outside the Decedent's control. The estate's legal representative respectfully submits that these circumstances constitute good cause for a waiver of any overstay-related fines, penalties, or future entry restrictions that might otherwise attach to the Decedent's immigration record.`;

  y = drawParagraph(page, regularFont, explanation, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 12;

  const request = `We respectfully request that your office: (1) waive any monetary penalty associated with the overstay period identified above; (2) confirm that no adverse immigration record will attach to the Decedent's estate or surviving family members as a result of this overstay; and (3) acknowledge receipt of this petition in writing for inclusion in the probate file. Supporting documentation - including the Affidavit of Assets & Lineage and the Chronological Travel Timeline Schedule - is enclosed with this petition.`;

  y = drawParagraph(page, regularFont, request, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 24;

  page.drawText("Respectfully submitted,", {
    x: MARGIN, y, size: 10.5, font: regularFont, color: rgb(0.15, 0.15, 0.17),
  });
  y -= 20;

  // Signature A — same lawyer signature as Affidavit (per spec)
  if (parties?.lawyerSignature) {
    y = await embedSignature(pdfDoc, page, boldFont, parties.lawyerSignature, MARGIN, y, 240, 60);
  } else {
    const fallbackName = estate.filingLawyerName || "Filing Counsel";
    page.drawText(fallbackName, { x: MARGIN + 2, y: y - 22, size: 20, font: boldFont, color: rgb(0.08, 0.08, 0.55), opacity: 0.9 });
    page.drawLine({ start: { x: MARGIN, y: y - 28 }, end: { x: MARGIN + 180, y: y - 28 }, thickness: 1.2, color: rgb(0.08, 0.08, 0.55), opacity: 0.7 });
    y -= 42;
  }

  page.drawText("Signature of Filing Lawyer / Representative", {
    x: MARGIN, y, size: 9, font: regularFont, color: rgb(0.4, 0.4, 0.44),
  });
  y -= 20;
  const lawyerName = parties?.lawyerSignature?.name || estate.filingLawyerName || "Filing Counsel";
  const lawyerFirm = estate.filingLawyerFirm || "Probaterra Automated Legal Services";
  page.drawText(`${lawyerName}, ${lawyerFirm}`, {
    x: MARGIN, y, size: 10, font: regularFont, color: rgb(0.15, 0.15, 0.17),
  });

  page.drawText("Probaterra . Document 5 of packet . Overstay Penalty Mitigation Letter", {
    x: MARGIN, y: 36, size: 8, font: regularFont, color: rgb(0.55, 0.55, 0.58),
  });
}
