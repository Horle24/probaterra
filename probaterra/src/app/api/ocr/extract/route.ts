import { NextRequest, NextResponse } from "next/server";
import { extractFlightDataMock } from "@/lib/ocrMock";

/**
 * POST /api/ocr/extract
 * Accepts a multipart/form-data upload (field name: "file") representing
 * a flight ticket (PDF or image). Runs it through the mock OCR pipeline
 * and returns structured flight data.
 *
 * To wire in real OCR:
 *  - Images: pipe the buffer through Tesseract.js's `recognize()` here.
 *  - PDFs: rasterize the first page (e.g. pdf-lib + a canvas renderer, or
 *    pdf2pic) then run the same Tesseract.js pipeline, OR send straight
 *    to Google Cloud Vision's `documentTextDetection`.
 *  - Either way, feed the raw recognized text into a small parser (regex
 *    or a structured-output LLM call) to populate the same FlightRecord
 *    fields this mock returns, so no caller code needs to change.
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No file uploaded. Expected multipart field 'file'." },
        { status: 400 }
      );
    }

    // Basic validation — mirror this in the real implementation before
    // sending bytes to a paid OCR API.
    const allowedTypes = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    if (file.type && !allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}. Upload a PDF, PNG, or JPEG.` },
        { status: 400 }
      );
    }

    const target = formData.get("targetJurisdiction");
    const result = extractFlightDataMock(
      file.name,
      file.size,
      new Date(),
      typeof target === "string" && target ? target : undefined
    );

    return NextResponse.json({
      flight: result.flight,
      rawTextPreview: result.rawTextPreview,
      warnings: result.warnings,
    });
  } catch (err) {
    console.error("OCR extraction failed:", err);
    return NextResponse.json({ error: "OCR extraction failed." }, { status: 500 });
  }
}
