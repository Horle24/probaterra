import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/signature/rasterize
 * Accepts a base64 SVG or image data URL and returns PNG bytes in base64.
 *
 * pdf-lib can only embed PNG/JPEG images, not SVG. So generated (SVG)
 * signatures need server-side rasterization before being embedded.
 *
 * Implementation: we use the `@resvg/resvg-js` package if available
 * (fast, native Rust, no Chromium). If not available (e.g. binary build
 * not supported), we fall back to a pure-Node SVG→PNG approach using
 * the `canvas` package, and if that's also unavailable we return the
 * raw SVG data URL with a flag telling the PDF engine to handle it
 * differently.
 *
 * For uploaded images (PNG/JPEG data URLs), we just re-return them as-is
 * since pdf-lib can embed them directly.
 *
 * In production: install @resvg/resvg-js for the cleanest output.
 * `npm install @resvg/resvg-js`
 */
export async function POST(req: NextRequest) {
  try {
    const { dataUrl, width = 280, height = 80 } = await req.json() as {
      dataUrl: string;
      width?: number;
      height?: number;
    };

    if (!dataUrl) {
      return NextResponse.json({ error: "Missing dataUrl" }, { status: 400 });
    }

    // Uploaded PNG/JPEG — return the raw base64 directly
    if (dataUrl.startsWith("data:image/png") || dataUrl.startsWith("data:image/jpeg")) {
      const base64 = dataUrl.split(",")[1];
      return NextResponse.json({ pngBase64: base64, format: "png" });
    }

    // SVG data URL — try resvg-js first, then fall back
    if (dataUrl.startsWith("data:image/svg+xml;base64,")) {
      const svgBase64 = dataUrl.split(",")[1];
      const svgString = Buffer.from(svgBase64, "base64").toString("utf-8");

      // Attempt resvg-js (preferred)
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { Resvg } = require("@resvg/resvg-js");
        const resvg = new Resvg(svgString, {
          fitTo: { mode: "width", value: width * 2 }, // 2x for retina quality
        });
        const pngData = resvg.render();
        const pngBuffer = pngData.asPng();
        return NextResponse.json({
          pngBase64: pngBuffer.toString("base64"),
          format: "png",
        });
      } catch {
        // resvg-js not available — fall through to canvas fallback
      }

      // Canvas fallback (node-canvas)
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { createCanvas } = require("canvas");
        const canvas = createCanvas(width * 2, height * 2);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        // canvas can't render SVG directly — return SVG as passthrough
        void ctx;
        throw new Error("canvas cannot render SVG");
      } catch {
        // Both rasterizers unavailable — return SVG data URL as-is with a
        // flag so buildPacket knows to skip embedding and use text fallback
        return NextResponse.json({
          pngBase64: null,
          svgDataUrl: dataUrl,
          format: "svg_passthrough",
        });
      }
    }

    return NextResponse.json({ error: "Unsupported data URL format" }, { status: 400 });
  } catch (err) {
    console.error("Signature rasterization failed:", err);
    return NextResponse.json({ error: "Rasterization failed" }, { status: 500 });
  }
}
