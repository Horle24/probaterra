import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { EstateBasics, JURISDICTIONS } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const MARGIN = 56;
const PAGE_WIDTH = 612; // US Letter, points
const PAGE_HEIGHT = 792;

function jurisdictionLabel(value: string): string {
  return JURISDICTIONS.find((j) => j.value === value)?.label ?? value;
}

function drawHeading(page: PDFPage, font: PDFFont, text: string, y: number, size = 16) {
  page.drawText(text, {
    x: MARGIN,
    y,
    size,
    font,
    color: rgb(0.1, 0.1, 0.12),
  });
}

function drawParagraph(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  size = 10.5,
  lineHeight = 15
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
 * Builds the "Affidavit of Assets & Lineage" page(s) — a standardized
 * inheritance declaration template, lightly adapted per target
 * jurisdiction. This is a structural MVP template, not legal advice;
 * a real deployment would have jurisdiction-specific templates reviewed
 * by local counsel.
 */
export async function buildAffidavitPage(
  pdfDoc: PDFDocument,
  regularFont: PDFFont,
  boldFont: PDFFont,
  estate: EstateBasics
): Promise<void> {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  drawHeading(page, boldFont, "AFFIDAVIT OF ASSETS & LINEAGE", y, 18);
  y -= 22;
  page.drawText(
    `In the matter of the estate of the deceased, for filing in: ${jurisdictionLabel(
      estate.targetJurisdiction || "—"
    )}`,
    { x: MARGIN, y, size: 10, font: regularFont, color: rgb(0.4, 0.4, 0.44) }
  );
  y -= 24;

  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_WIDTH - MARGIN, y },
    thickness: 1,
    color: rgb(0.82, 0.82, 0.85),
  });
  y -= 28;

  const fields: [string, string][] = [
    ["Deceased's Full Name", estate.deceasedName || "—"],
    ["Date of Death", formatDate(estate.dateOfDeath)],
    ["Country of Domicile at Death", estate.countryOfDomicile || "—"],
    ["Target Filing Jurisdiction", jurisdictionLabel(estate.targetJurisdiction || "—")],
    ["Case Reference", estate.caseReference || "Not yet assigned"],
  ];

  for (const [label, value] of fields) {
    page.drawText(label.toUpperCase(), {
      x: MARGIN,
      y,
      size: 8.5,
      font: boldFont,
      color: rgb(0.45, 0.45, 0.5),
    });
    y -= 14;
    page.drawText(value, { x: MARGIN, y, size: 12, font: regularFont, color: rgb(0.1, 0.1, 0.12) });
    y -= 22;
  }

  y -= 10;
  drawHeading(page, boldFont, "DECLARATION", y, 12);
  y -= 20;

  const declaration = `I, the undersigned, being the duly appointed legal representative or filing counsel of record, do solemnly and sincerely declare that the foregoing particulars relating to the estate of ${
    estate.deceasedName || "the deceased"
  } are true and correct to the best of my knowledge, information, and belief. This affidavit is submitted in support of cross-border probate proceedings in ${jurisdictionLabel(
    estate.targetJurisdiction || "the target jurisdiction"
  )}, and is intended to establish the lineage of assets and the legitimacy of the chain of inheritance for the purposes of estate administration, asset transfer, and any associated tax or customs clearance.`;

  y = drawParagraph(page, regularFont, declaration, MARGIN, y, PAGE_WIDTH - MARGIN * 2);

  y -= 30;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: MARGIN + 220, y },
    thickness: 0.75,
    color: rgb(0.3, 0.3, 0.34),
  });
  y -= 14;
  page.drawText("Signature of Filing Lawyer / Representative", {
    x: MARGIN,
    y,
    size: 9,
    font: regularFont,
    color: rgb(0.4, 0.4, 0.44),
  });

  y -= 28;
  page.drawText(`Name: ${estate.filingLawyerName || "—"}`, {
    x: MARGIN,
    y,
    size: 10,
    font: regularFont,
    color: rgb(0.15, 0.15, 0.17),
  });
  y -= 16;
  page.drawText(`Firm: ${estate.filingLawyerFirm || "—"}`, {
    x: MARGIN,
    y,
    size: 10,
    font: regularFont,
    color: rgb(0.15, 0.15, 0.17),
  });

  // Footer
  page.drawText("Probaterra · Document 1 of 3 · Affidavit of Assets & Lineage", {
    x: MARGIN,
    y: 36,
    size: 8,
    font: regularFont,
    color: rgb(0.55, 0.55, 0.58),
  });
}
