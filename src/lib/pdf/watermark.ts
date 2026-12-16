import { PDFDocument, PDFFont, rgb, degrees } from "pdf-lib";

/**
 * Stamps a diagonal "PREVIEW ONLY" watermark across every page of the
 * given PDFDocument, in place. Designed to be unmissable but not destroy
 * legibility of the underlying text - same intent as the CSS diagonal
 * overlay used in the in-browser preview.
 */
export async function applyPreviewWatermark(
  pdfDoc: PDFDocument,
  font: PDFFont,
  text = "PREVIEW ONLY - PAY TOKEN TO REMOVE"
): Promise<void> {
  const pages = pdfDoc.getPages();

  for (const page of pages) {
    const { width, height } = page.getSize();
    const fontSize = 28;

    // Repeat the watermark in a loose grid across the page so it can't be
    // cropped out and remains visible regardless of page content layout.
    const stepX = 260;
    const stepY = 160;

    for (let y = -height * 0.2; y < height * 1.2; y += stepY) {
      for (let x = -width * 0.2; x < width * 1.2; x += stepX) {
        page.drawText(text, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(0.85, 0.15, 0.15),
          opacity: 0.18,
          rotate: degrees(35),
        });
      }
    }

    // One larger, centered watermark for emphasis.
    page.drawText(text, {
      x: width / 2 - 230,
      y: height / 2,
      size: 34,
      font,
      color: rgb(0.85, 0.15, 0.15),
      opacity: 0.28,
      rotate: degrees(35),
    });
  }
}
