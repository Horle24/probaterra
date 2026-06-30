import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { IntakeData, GeneratedPacket } from "@/lib/types";
import { generateId } from "@/lib/utils";
import { buildAffidavitPage } from "./affidavit";
import { buildTravelTimelinePage } from "./travelTimeline";
import { buildMitigationLetterPage } from "./mitigationLetter";
import { applyPreviewWatermark } from "./watermark";
import { generateVerificationStamp } from "./verification";

interface BuildOptions {
  watermarked: boolean;
}

/**
 * Builds the full document packet (1-3 PDFs merged into a single file)
 * from intake data, then either:
 *  - applies the diagonal "PREVIEW ONLY" watermark (paywall preview), or
 *  - stamps a verification footer on every page (paid / final copy).
 *
 * Returns base64-encoded PDF bytes plus metadata about which documents
 * were included, ready to hand back from an API route.
 */
export async function buildDocumentPacket(
  intake: IntakeData,
  options: BuildOptions
): Promise<GeneratedPacket> {
  const pdfDoc = await PDFDocument.create();
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const includedDocs: GeneratedPacket["documents"] = [];

  // Document 1 — always included
  await buildAffidavitPage(pdfDoc, regularFont, boldFont, intake.estate);
  includedDocs.push({
    id: "affidavit",
    title: "Affidavit of Assets & Lineage",
    included: true,
  });

  // Document 2 — always included
  await buildTravelTimelinePage(pdfDoc, regularFont, boldFont, intake.flights, intake.presence);
  includedDocs.push({
    id: "timeline",
    title: "Chronological Travel Timeline Schedule",
    included: true,
  });

  // Document 3 — conditional on overstay flag
  const overstay = intake.presence?.overstayDetected ?? false;
  if (overstay && intake.presence) {
    await buildMitigationLetterPage(pdfDoc, regularFont, boldFont, intake.estate, intake.presence);
    includedDocs.push({
      id: "mitigation",
      title: "Overstay Penalty Mitigation Letter",
      included: true,
    });
  } else {
    includedDocs.push({
      id: "mitigation",
      title: "Overstay Penalty Mitigation Letter",
      included: false,
    });
  }

  const packetId = generateId("pkt");

  if (options.watermarked) {
    await applyPreviewWatermark(pdfDoc, boldFont);
  } else {
    const stamp = generateVerificationStamp(packetId);
    const pages = pdfDoc.getPages();
    for (const page of pages) {
      const { width } = page.getSize();
      page.drawText(stamp.display, {
        x: width / 2 - regularFont.widthOfTextAtSize(stamp.display, 7) / 2,
        y: 16,
        size: 7,
        font: regularFont,
        color: rgb(0.3, 0.3, 0.34),
      });
    }
  }

  const bytes = await pdfDoc.save();
  const pdfBase64 = Buffer.from(bytes).toString("base64");

  return {
    packetId,
    generatedAt: new Date().toISOString(),
    watermarked: options.watermarked,
    documents: includedDocs,
    pdfBase64,
  };
}
