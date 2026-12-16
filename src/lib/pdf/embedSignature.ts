import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { SignatureData } from "@/lib/types";
import { generateSignatureSvg } from "@/lib/signatureGen";

/**
 * Embeds a signature onto a PDF page. Handles three cases:
 *
 * 1. Uploaded image (PNG/JPEG) — decode base64 and embed directly
 * 2. Generated SVG — try to rasterize server-side, embed as PNG
 * 3. Fallback — if rasterization fails (no native renderer available),
 *    render the name in stylized italic text instead. This is always
 *    visually acceptable for an MVP and avoids hard dependencies on
 *    system-level SVG renderers.
 *
 * Returns the new Y cursor position after the signature area.
 */
export async function embedSignature(
  pdfDoc: PDFDocument,
  page: PDFPage,
  font: PDFFont,
  sig: SignatureData,
  x: number,
  y: number,
  maxWidth = 240,
  height = 60
): Promise<number> {

  // ── Case 1: Uploaded image ──────────────────────────────────────────
  if (sig.mode === "uploaded" && sig.imageDataUrl) {
    try {
      const [, base64] = sig.imageDataUrl.split(",");
      const bytes = Buffer.from(base64, "base64");

      let image;
      if (sig.imageDataUrl.startsWith("data:image/png")) {
        image = await pdfDoc.embedPng(bytes);
      } else {
        image = await pdfDoc.embedJpg(bytes);
      }

      // Scale proportionally, capped at maxWidth × height
      const { width: iw, height: ih } = image.scale(1);
      const scale = Math.min(maxWidth / iw, height / ih, 1);
      const drawW = iw * scale;
      const drawH = ih * scale;

      page.drawImage(image, { x, y: y - drawH, width: drawW, height: drawH });
      return y - drawH - 4;
    } catch {
      // Fall through to text fallback if image is corrupt
    }
  }

  // ── Case 2: Generated SVG → try server-side rasterization ──────────
  if (sig.mode === "generated") {
    const variantIndex = sig.variantIndex ?? 0;
    const svgDataUrl = generateSignatureSvg(sig.name, variantIndex);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/signature`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: svgDataUrl, width: maxWidth, height }),
      });

      if (res.ok) {
        const data = await res.json() as {
          format: string;
          pngBase64?: string;
          svgDataUrl?: string;
        };

        if (data.format === "png" && data.pngBase64) {
          const bytes = Buffer.from(data.pngBase64, "base64");
          const image = await pdfDoc.embedPng(bytes);
          const { width: iw, height: ih } = image.scale(1);
          const scale = Math.min(maxWidth / iw, height / ih, 1);
          const drawW = iw * scale;
          const drawH = ih * scale;
          page.drawImage(image, { x, y: y - drawH, width: drawW, height: drawH });
          return y - drawH - 4;
        }
      }
    } catch {
      // Rasterization unavailable — fall through to text
    }
  }

  // ── Case 3: Text fallback (always works, looks clean) ──────────────
  // Render the name in italic blue at a large size with an underline,
  // visually similar to a cursive signature.
  const name = sig.name || "Authorised Signatory";
  const fontSize = 22;
  const BLUE = rgb(0.08, 0.08, 0.55);

  page.drawText(name, {
    x: x + 2,
    y: y - fontSize - 2,
    size: fontSize,
    font,
    color: BLUE,
    opacity: 0.9,
  });

  // Underline stroke
  const textWidth = Math.min(font.widthOfTextAtSize(name, fontSize), maxWidth);
  page.drawLine({
    start: { x, y: y - fontSize - 8 },
    end: { x: x + textWidth + 10, y: y - fontSize - 8 },
    thickness: 1.2,
    color: BLUE,
    opacity: 0.7,
  });

  return y - fontSize - 20;
}
