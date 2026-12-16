import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { EstateBasics, JURISDICTIONS, PacketParties } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { embedSignature } from "./embedSignature";

const MARGIN = 56;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const TEXT_COLOR = rgb(0.1, 0.1, 0.12);
const MUTED_COLOR = rgb(0.4, 0.4, 0.44);
const LABEL_COLOR = rgb(0.45, 0.45, 0.5);

function jurisdictionLabel(value: string): string {
  return JURISDICTIONS.find((j) => j.value === value)?.label ?? value;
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
    const testLine = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(testLine, size) > maxWidth && line) {
      page.drawText(line, { x, y: cursorY, size, font, color: TEXT_COLOR });
      line = word;
      cursorY -= lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    page.drawText(line, { x, y: cursorY, size, font, color: TEXT_COLOR });
    cursorY -= lineHeight;
  }
  return cursorY;
}

/**
 * Pool of declaration paragraphs - one is chosen per packet using a
 * deterministic hash of the deceased's name + date of death, so the
 * same case always produces the same declaration (reproducible) but
 * different cases get different wording (unique each time).
 */
const DECLARATION_TEMPLATES = [
  (name: string, jurisdiction: string, dateOfDeath: string) =>
    `I, the undersigned legal representative or filing counsel of record, do hereby solemnly swear and affirm, under the penalties of perjury, that all particulars stated herein regarding the estate of ${name} are complete, accurate, and true to the best of my knowledge and belief. This sworn affidavit is tendered in the course of cross-border probate proceedings in ${jurisdiction} and is intended to formally establish the lawful chain of inheritance, the nature and extent of assets held by the deceased at the time of passing on ${formatDate(dateOfDeath)}, and the entitlement of named beneficiaries thereto.`,

  (name: string, jurisdiction: string, dateOfDeath: string) =>
    `By the execution of this affidavit, I, as duly authorised counsel for the estate, do make full and frank disclosure that the information contained within this document relating to the estate of the late ${name} is furnished in good faith and represents, to the fullest extent of my knowledge, a truthful account of the decedent's assets, lineage, and testamentary wishes as they stood at the date of death on ${formatDate(dateOfDeath)}. This declaration is made for the express purpose of facilitating the administration of the estate under the laws and jurisdiction of ${jurisdiction}.`,

  (name: string, jurisdiction: string, dateOfDeath: string) =>
    `The undersigned, acting in the capacity of legal counsel duly retained by the estate of ${name} (deceased ${formatDate(dateOfDeath)}), does hereby solemnly declare and attest that the contents of this affidavit are not made for the purpose of deceit, misdirection, or any unlawful gain, but are submitted in lawful compliance with the probate and succession laws applicable in ${jurisdiction}. Every assertion herein regarding the lineage, domicile, and asset holdings of the deceased is supported to the best of my professional ability and is verifiable upon lawful request.`,

  (name: string, jurisdiction: string, dateOfDeath: string) =>
    `I make this solemn declaration conscientiously believing it to be true, and by virtue of the provisions of applicable law governing declarations and affidavits in matters of international estate succession. The particulars herein pertain to the estate of ${name}, deceased on ${formatDate(dateOfDeath)}, and are submitted to competent authorities in ${jurisdiction} for the purpose of establishing legal entitlement to the estate, facilitating asset transfer, and satisfying any applicable customs, tax, or immigration clearance requirements arising from the cross-border nature of this estate.`,

  (name: string, jurisdiction: string, dateOfDeath: string) =>
    `This affidavit is executed by the undersigned representative of the estate of the late ${name} (date of passing: ${formatDate(dateOfDeath)}) in full knowledge of the legal consequences attending false statutory declarations. All statements made herein concerning the decedent's lineage, domicile at the time of death, and the identities of lawful beneficiaries are offered in strict conformity with the truth as known to me, and are proffered for the purpose of satisfying the evidentiary requirements of the probate court or relevant authority exercising jurisdiction over this estate in ${jurisdiction}.`,
];

/** Pick a template deterministically from the deceased's name and date */
function pickTemplate(name: string, dateOfDeath: string): number {
  let hash = 0;
  const seed = `${name}|${dateOfDeath}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % DECLARATION_TEMPLATES.length;
}

/** Draws a stylised "Artificial Auto" signature */
function drawAutoSignature(page: PDFPage, font: PDFFont, x: number, y: number): number {
  // Draw a decorative italic-style signature line
  page.drawText("Artificial Auto", {
    x: x + 2,
    y: y - 2,
    size: 18,
    font,
    color: rgb(0.08, 0.08, 0.55),
    opacity: 0.85,
  });
  // Underline to mimic a signature stroke
  page.drawLine({
    start: { x, y: y - 6 },
    end: { x: x + 180, y: y - 6 },
    thickness: 1.2,
    color: rgb(0.08, 0.08, 0.55),
    opacity: 0.7,
  });
  return y - 28;
}

export async function buildAffidavitPage(
  pdfDoc: PDFDocument,
  regularFont: PDFFont,
  boldFont: PDFFont,
  estate: EstateBasics,
  parties: PacketParties | null
): Promise<void> {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  page.drawText("AFFIDAVIT OF ASSETS & LINEAGE", { x: MARGIN, y, size: 18, font: boldFont, color: TEXT_COLOR });
  y -= 22;
  page.drawText(`In the matter of the estate of the deceased, for filing in: ${jurisdictionLabel(estate.targetJurisdiction || "-")}`, {
    x: MARGIN, y, size: 10, font: regularFont, color: MUTED_COLOR,
  });
  y -= 24;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_WIDTH - MARGIN, y }, thickness: 1, color: rgb(0.82, 0.82, 0.85) });
  y -= 28;

  const fields: [string, string][] = [
    ["Deceased's Full Name", estate.deceasedName || "-"],
    ["Date of Death", formatDate(estate.dateOfDeath)],
    ["Country of Domicile at Death", estate.countryOfDomicile || "-"],
    ["Target Filing Jurisdiction", jurisdictionLabel(estate.targetJurisdiction || "-")],
    ["Case Reference", estate.caseReference || "Not yet assigned"],
  ];

  for (const [label, value] of fields) {
    page.drawText(label.toUpperCase(), { x: MARGIN, y, size: 8.5, font: boldFont, color: LABEL_COLOR });
    y -= 14;
    page.drawText(value, { x: MARGIN, y, size: 12, font: regularFont, color: TEXT_COLOR });
    y -= 22;
  }

  y -= 10;
  page.drawText("DECLARATION", { x: MARGIN, y, size: 12, font: boldFont, color: TEXT_COLOR });
  y -= 20;

  // Pick rotating declaration wording
  const templateIndex = pickTemplate(estate.deceasedName, estate.dateOfDeath);
  const declarationText = DECLARATION_TEMPLATES[templateIndex](
    estate.deceasedName || "the deceased",
    jurisdictionLabel(estate.targetJurisdiction || "the filing jurisdiction"),
    estate.dateOfDeath
  );

  y = drawParagraph(page, regularFont, declarationText, MARGIN, y, PAGE_WIDTH - MARGIN * 2);
  y -= 24;

  page.drawText("Authorised Signature:", { x: MARGIN, y, size: 9, font: regularFont, color: MUTED_COLOR });
  y -= 20;

  // Signature A — lawyer (distinct from all other docs)
  if (parties?.lawyerSignature) {
    y = await embedSignature(pdfDoc, page, boldFont, parties.lawyerSignature, MARGIN, y, 240, 60);
  } else {
    // fallback
    y = drawAutoSignature(page, boldFont, MARGIN, y);
  }
  y -= 6;

  const lawyerName = parties?.lawyerSignature?.name || estate.filingLawyerName || "Artificial Auto";
  const lawyerFirm = estate.filingLawyerFirm || "Probaterra Automated Legal Services";
  page.drawText(`Name: ${lawyerName}`, { x: MARGIN, y, size: 10, font: regularFont, color: TEXT_COLOR });
  y -= 16;
  page.drawText(`Firm: ${lawyerFirm}`, { x: MARGIN, y, size: 10, font: regularFont, color: TEXT_COLOR });
  y -= 16;
  page.drawText(`Date: ${formatDate(new Date().toISOString())}`, { x: MARGIN, y, size: 10, font: regularFont, color: TEXT_COLOR });

  page.drawText("Probaterra . Document 2 of packet . Affidavit of Assets & Lineage", {
    x: MARGIN, y: 36, size: 8, font: regularFont, color: rgb(0.55, 0.55, 0.58),
  });
}
