import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { EstateBasics, JURISDICTIONS, OverstayChoice, PacketParties } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { embedSignature } from "./embedSignature";

const MARGIN = 56;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const TEXT_COLOR = rgb(0.1, 0.1, 0.12);
const MUTED_COLOR = rgb(0.4, 0.4, 0.44);
const BLUE = rgb(0.08, 0.08, 0.55);

function jurisdictionLabel(v: string) {
  return JURISDICTIONS.find((j) => j.value === v)?.label ?? v;
}

function drawParagraph(
  page: PDFPage, font: PDFFont, text: string,
  x: number, y: number, maxWidth: number,
  size = 10.5, lineHeight = 15.5
): number {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;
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

/**
 * Cover Letter - issued by the property insurance company.
 * Uses Signature B (insurance company head).
 */
export async function buildCoverLetter(
  pdfDoc: PDFDocument,
  regularFont: PDFFont,
  boldFont: PDFFont,
  estate: EstateBasics,
  overstayChoice: OverstayChoice,
  overstayDetected: boolean,
  totalDays: number,
  documentCount: number,
  parties: PacketParties | null
): Promise<void> {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  const insuranceName = parties?.insurance?.companyName || "Mutual Heritage Property Insurance Ltd.";
  const insuranceAddress = parties?.insurance?.companyAddress || "Estate & Probate Division";
  const insuranceHead = parties?.insurance?.headName || "Head of Insurance";

  // Letterhead — insurance company
  page.drawText(insuranceName.toUpperCase(), { x: MARGIN, y, size: 16, font: boldFont, color: BLUE });
  y -= 16;
  page.drawText(insuranceAddress, { x: MARGIN, y, size: 9, font: regularFont, color: MUTED_COLOR });
  y -= 28;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_WIDTH - MARGIN, y }, thickness: 1.5, color: BLUE });
  y -= 26;

  page.drawText(formatDate(new Date().toISOString()), { x: MARGIN, y, size: 10, font: regularFont, color: MUTED_COLOR });
  y -= 22;

  page.drawText(`RE: ESTATE OF ${(estate.deceasedName || "THE DECEASED").toUpperCase()}`, {
    x: MARGIN, y, size: 13, font: boldFont, color: TEXT_COLOR,
  });
  y -= 14;
  page.drawText(
    `Filing Jurisdiction: ${jurisdictionLabel(estate.targetJurisdiction || "-")} . Case Ref: ${estate.caseReference || "Pending"}`,
    { x: MARGIN, y, size: 9.5, font: regularFont, color: MUTED_COLOR }
  );
  y -= 26;

  page.drawText("To Whom It May Concern,", { x: MARGIN, y, size: 10.5, font: regularFont, color: TEXT_COLOR });
  y -= 18;

  const intro = `This cover letter is issued by ${insuranceName} in connection with the estate of the late ${estate.deceasedName || "the deceased"}, who passed away on ${formatDate(estate.dateOfDeath)} while domiciled in ${estate.countryOfDomicile || "the country of origin"}. As the property insurer of record for this estate, we hereby transmit the enclosed cross-border probate document packet to support proceedings in ${jurisdictionLabel(estate.targetJurisdiction || "the target jurisdiction")}.`;
  y = drawParagraph(page, regularFont, intro, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 10;

  const presenceSummary = overstayDetected || overstayChoice === "yes"
    ? `The travel records submitted for this matter reflect a total recorded presence of ${totalDays} consecutive days in the target jurisdiction, which meets or exceeds the standard 90-day threshold. Accordingly, this packet includes an Overstay Penalty Mitigation Letter and a Fine Waiver Petition in addition to the standard estate documents. ${insuranceName} confirms that no insurance claim is outstanding in connection with the overstay period.`
    : `The travel records submitted confirm a total recorded presence of ${totalDays} consecutive days in the target jurisdiction, within the permitted period. An Embassy Clearance Letter confirming lawful presence is enclosed. ${insuranceName} confirms there are no outstanding insurance claims relating to this period.`;
  y = drawParagraph(page, regularFont, presenceSummary, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 18;

  page.drawText("DOCUMENTS ENCLOSED IN THIS PACKET:", { x: MARGIN, y, size: 10, font: boldFont, color: TEXT_COLOR });
  y -= 16;
  const docs = [
    "1. Cover Letter (this document)",
    "2. Affidavit of Assets & Lineage",
    "3. Chronological Travel Timeline Schedule",
    "4. Embassy Clearance Letter",
    ...(overstayDetected || overstayChoice === "yes"
      ? ["5. Overstay Penalty Mitigation Letter", "6. Fine Waiver Petition"]
      : []),
  ];
  for (const doc of docs) {
    page.drawText(doc, { x: MARGIN + 12, y, size: 10, font: regularFont, color: TEXT_COLOR });
    y -= 15;
  }

  y -= 14;
  const closing = `All ${documentCount} documents in this packet have been prepared and certified by ${insuranceName} in cooperation with the filing counsel of record. Please present the full packet to the relevant probate authority, immigration office, or embassy as directed.`;
  y = drawParagraph(page, regularFont, closing, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 20;

  page.drawText("Yours faithfully,", { x: MARGIN, y, size: 10.5, font: regularFont, color: TEXT_COLOR });
  y -= 22;

  // Signature B — insurance company head
  if (parties?.insurance?.signature) {
    y = await embedSignature(pdfDoc, page, boldFont, parties.insurance.signature, MARGIN, y, 240, 60);
  } else {
    // Fallback text signature
    page.drawText("Authorised Signatory", { x: MARGIN + 2, y: y - 24, size: 18, font: boldFont, color: BLUE, opacity: 0.88 });
    page.drawLine({ start: { x: MARGIN, y: y - 30 }, end: { x: MARGIN + 190, y: y - 30 }, thickness: 1.2, color: BLUE, opacity: 0.7 });
    y -= 46;
  }

  page.drawText(`${insuranceHead}`, { x: MARGIN, y: y - 4, size: 10, font: boldFont, color: TEXT_COLOR });
  y -= 18;
  page.drawText(insuranceName, { x: MARGIN, y, size: 9.5, font: regularFont, color: MUTED_COLOR });

  page.drawText("Probaterra . Document 1 of packet . Cover Letter", {
    x: MARGIN, y: 36, size: 8, font: regularFont, color: rgb(0.55, 0.55, 0.58),
  });
}
