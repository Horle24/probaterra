import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { IntakeData, GeneratedPacket } from "@/lib/types";
import { resolveStay } from "./stay";
import { generateId } from "@/lib/utils";
import { buildCoverLetter } from "./coverLetter";
import { buildAffidavitPage } from "./affidavit";
import { buildTravelTimelinePage } from "./travelTimeline";
import { buildEmbassyClearanceLetter } from "./embassyClearance";
import { buildMitigationLetterPage } from "./mitigationLetter";
import { buildFineWaiverPetition } from "./fineWaiver";
import { applyPreviewWatermark } from "./watermark";
import { generateVerificationStamp } from "./verification";

interface BuildOptions {
  watermarked: boolean;
}

/**
 * Assembles the full document packet, including all relevant documents
 * based on the user's overstay declaration and the presence calculation.
 *
 * Document order:
 *   1. Cover Letter        (always)
 *   2. Affidavit           (always)
 *   3. Travel Timeline     (always)
 *   4. Embassy Clearance   (always - content adapts for overstay vs clean)
 *   5. Mitigation Letter   (only when overstay)
 *   6. Fine Waiver         (only when overstay)
 */
export async function buildDocumentPacket(
  intake: IntakeData,
  options: BuildOptions
): Promise<GeneratedPacket> {
  const pdfDoc = await PDFDocument.create();
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const overstayActive =
    intake.presence?.overstayDetected ||
    intake.overstayChoice === "yes";

  const totalDays = resolveStay(intake.presence, intake.parties, !!overstayActive).totalDays;
  const includedDocs: GeneratedPacket["documents"] = [];

  // --- Document 1: Cover Letter ---
  await buildCoverLetter(
    pdfDoc, regularFont, boldFont,
    intake.estate,
    intake.overstayChoice,
    overstayActive,
    totalDays,
    overstayActive ? 6 : 4,
    intake.parties
  );
  includedDocs.push({ id: "cover_letter", title: "Cover Letter", included: true });

  // --- Document 2: Affidavit of Assets & Lineage ---
  await buildAffidavitPage(pdfDoc, regularFont, boldFont, intake.estate, intake.parties);
  includedDocs.push({ id: "affidavit", title: "Affidavit of Assets & Lineage", included: true });

  // --- Document 3: Travel Timeline ---
  await buildTravelTimelinePage(pdfDoc, regularFont, boldFont, intake.flights, intake.presence);
  includedDocs.push({ id: "timeline", title: "Chronological Travel Timeline Schedule", included: true });

  // --- Document 4: Embassy Clearance Letter ---
  await buildEmbassyClearanceLetter(
    pdfDoc, regularFont, boldFont,
    intake.estate,
    intake.presence,
    overstayActive,
    intake.parties
  );
  includedDocs.push({ id: "embassy_clearance", title: "Embassy Clearance Letter", included: true });

  // --- Documents 5 & 6: Overstay track only ---
  if (overstayActive && intake.presence) {
    await buildMitigationLetterPage(pdfDoc, regularFont, boldFont, intake.estate, intake.presence, intake.parties);
    includedDocs.push({ id: "mitigation", title: "Overstay Penalty Mitigation Letter", included: true });

    await buildFineWaiverPetition(pdfDoc, regularFont, boldFont, intake.estate, intake.presence, intake.parties);
    includedDocs.push({ id: "fine_waiver", title: "Fine Waiver Petition", included: true });
  } else {
    includedDocs.push({ id: "mitigation", title: "Overstay Penalty Mitigation Letter", included: false });
    includedDocs.push({ id: "fine_waiver", title: "Fine Waiver Petition", included: false });
  }

  const packetId = generateId("pkt");

  if (options.watermarked) {
    await applyPreviewWatermark(pdfDoc, boldFont);
  } else {
    // Verified copy: stamp footer on every page (made larger and more prominent)
    const stamp = generateVerificationStamp(packetId);
    const pages = pdfDoc.getPages();
    for (const page of pages) {
      const { width } = page.getSize();

      // Light banner behind the stamp so it's always visible regardless of content
      page.drawRectangle({
        x: 0, y: 0, width, height: 28,
        color: rgb(0.95, 0.95, 0.98),
        borderColor: rgb(0.8, 0.8, 0.88),
        borderWidth: 0.5,
      });

      // Verification stamp text - centred, now clearly visible
      const stampText = stamp.display;
      const textWidth = regularFont.widthOfTextAtSize(stampText, 7);
      page.drawText(stampText, {
        x: Math.max(8, width / 2 - textWidth / 2),
        y: 10,
        size: 7,
        font: regularFont,
        color: rgb(0.2, 0.2, 0.5),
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
