import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { EstateBasics, JURISDICTIONS, PacketParties, PresenceCalculation } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { embedSignature } from "./embedSignature";
import { resolveStay } from "./stay";

const MARGIN = 56;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const TEXT_COLOR = rgb(0.1, 0.1, 0.12);
const MUTED_COLOR = rgb(0.4, 0.4, 0.44);
const OFFICIAL_BLUE = rgb(0.08, 0.08, 0.55);

function jurisdictionLabel(v: string) {
  return JURISDICTIONS.find((j) => j.value === v)?.label ?? v;
}

function drawParagraph(page: PDFPage, font: PDFFont, text: string, x: number, y: number, maxWidth: number, size = 10.5, lineHeight = 15.5): number {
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

export async function buildEmbassyClearanceLetter(
  pdfDoc: PDFDocument,
  regularFont: PDFFont,
  boldFont: PDFFont,
  estate: EstateBasics,
  presence: PresenceCalculation | null,
  overstayDetected: boolean,
  parties: PacketParties | null = null
): Promise<void> {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;
  const jLabel = jurisdictionLabel(estate.targetJurisdiction || "-");

  // Official letterhead box
  page.drawRectangle({ x: MARGIN, y: y - 48, width: PAGE_WIDTH - MARGIN * 2, height: 60, color: OFFICIAL_BLUE });
  page.drawText("EMBASSY CLEARANCE LETTER", { x: MARGIN + 14, y: y - 16, size: 15, font: boldFont, color: rgb(1, 1, 1) });
  page.drawText(`Issued by the Office of Consular Affairs . ${jLabel}`, { x: MARGIN + 14, y: y - 34, size: 9, font: regularFont, color: rgb(0.8, 0.8, 0.95) });
  y -= 70;

  page.drawText(formatDate(new Date().toISOString()), { x: MARGIN, y, size: 10, font: regularFont, color: MUTED_COLOR });
  y -= 24;

  page.drawText("To All Concerned Authorities,", { x: MARGIN, y, size: 10.5, font: regularFont, color: TEXT_COLOR });
  y -= 20;

  const subject = overstayDetected
    ? `RE: CLEARANCE OF IMMIGRATION RECORD - ${(estate.deceasedName || "THE DECEASED").toUpperCase()}`
    : `RE: CONFIRMATION OF LAWFUL PRESENCE - ${(estate.deceasedName || "THE DECEASED").toUpperCase()}`;

  page.drawText(subject, { x: MARGIN, y, size: 11, font: boldFont, color: TEXT_COLOR });
  y -= 22;

  const body1 = overstayDetected
    ? `This letter is issued by the Consular Affairs Division of the Embassy of ${jLabel} to formally acknowledge and certify the resolution of an immigration overstay matter pertaining to the estate of the late ${estate.deceasedName || "the deceased"}, who passed away on ${formatDate(estate.dateOfDeath)} while domiciled in ${estate.countryOfDomicile || "the country of origin"}.`
    : `This letter is issued by the Consular Affairs Division of the Embassy of ${jLabel} to formally confirm that the late ${estate.deceasedName || "the deceased"}, who passed away on ${formatDate(estate.dateOfDeath)}, was lawfully present in ${jLabel} throughout the relevant period and did not exceed the permitted duration of stay.`;
  y = drawParagraph(page, regularFont, body1, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 12;

  const { totalDays, daysOver, threshold } = resolveStay(presence, parties, overstayDetected);
  const body2 = overstayDetected
    ? `Records indicate that the deceased was present in ${jLabel} for a total of ${totalDays} consecutive days, exceeding the standard ${threshold}-day threshold by ${daysOver} days. Following review of the accompanying Overstay Penalty Mitigation Letter and Fine Waiver Petition, and having considered the exceptional and compassionate circumstances presented - namely the medical emergency and subsequent passing of the individual - the Embassy is satisfied that the overstay was involuntary and not the result of any deliberate disregard for immigration requirements.`
    : `Records confirm the deceased was present in ${jLabel} for a period of ${totalDays} days, which was within the lawful limit. No immigration violations were recorded during this period.`;
  y = drawParagraph(page, regularFont, body2, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 12;

  const body3 = overstayDetected
    ? `Accordingly, this Embassy hereby clears all outstanding immigration fines and encumbrances associated with the aforesaid overstay. Border and immigration authorities are respectfully requested to treat this clearance as conclusive for the purposes of estate administration, asset repatriation, and any future travel by surviving family members. This clearance does not affect any separate criminal, civil, or tax matters that may be pending.`
    : `This letter serves as official confirmation of lawful presence and is issued to facilitate the cross-border probate and estate administration process. Relevant authorities are requested to accept this document as conclusive evidence of immigration compliance for the period in question.`;
  y = drawParagraph(page, regularFont, body3, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 24;

  // Stamp box
  page.drawRectangle({ x: PAGE_WIDTH - MARGIN - 120, y: y - 60, width: 120, height: 60, borderColor: OFFICIAL_BLUE, borderWidth: 1.5, color: rgb(0.96, 0.96, 0.99) });
  page.drawText("OFFICIAL SEAL", { x: PAGE_WIDTH - MARGIN - 105, y: y - 22, size: 8, font: boldFont, color: OFFICIAL_BLUE });
  page.drawText("EMBASSY OF", { x: PAGE_WIDTH - MARGIN - 105, y: y - 34, size: 7, font: regularFont, color: OFFICIAL_BLUE });
  // Shrink-to-fit instead of truncating, so long names ("Trinidad and Tobago",
  // "United Arab Emirates") print in full inside the seal box.
  const sealLabel = jLabel.toUpperCase();
  const sealMaxWidth = 104;
  const sealNatural = boldFont.widthOfTextAtSize(sealLabel, 7);
  const sealSize = sealNatural > sealMaxWidth ? (7 * sealMaxWidth) / sealNatural : 7;
  page.drawText(sealLabel, { x: PAGE_WIDTH - MARGIN - 105, y: y - 46, size: sealSize, font: boldFont, color: OFFICIAL_BLUE });

  const officerName = parties?.embassy?.officerName || "Consular Officer";
  const officerTitle = parties?.embassy?.officerTitle || "Senior Consular Officer";

  page.drawText("Authorised Signatory:", { x: MARGIN, y, size: 9, font: regularFont, color: MUTED_COLOR });
  y -= 18;

  if (parties?.embassy?.signature) {
    y = await embedSignature(pdfDoc, page, boldFont, parties.embassy.signature, MARGIN, y, 240, 60);
  } else {
    // Fallback text signature
    page.drawText(officerName, { x: MARGIN + 2, y: y - 22, size: 22, font: boldFont, color: OFFICIAL_BLUE, opacity: 0.9 });
    page.drawLine({ start: { x: MARGIN, y: y - 28 }, end: { x: MARGIN + 180, y: y - 28 }, thickness: 1.2, color: OFFICIAL_BLUE, opacity: 0.7 });
    y -= 40;
  }

  y -= 6;
  page.drawText(`${officerName}`, { x: MARGIN, y, size: 10, font: boldFont, color: TEXT_COLOR });
  y -= 14;
  page.drawText(`${officerTitle}, Embassy of ${jLabel}`, { x: MARGIN, y, size: 9.5, font: regularFont, color: TEXT_COLOR });
  y -= 14;
  page.drawText("cc: Filing Counsel . Probate Court . Immigration Authority", { x: MARGIN, y, size: 8.5, font: regularFont, color: MUTED_COLOR });

  page.drawText("Probaterra . Document 4 of packet . Embassy Clearance Letter", {
    x: MARGIN, y: 36, size: 8, font: regularFont, color: rgb(0.55, 0.55, 0.58),
  });
}
