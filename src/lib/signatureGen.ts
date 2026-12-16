/**
 * SIGNATURE GENERATION ENGINE
 * -----------------------------------------------------------------------
 * Takes a person's name and produces 5 visually distinct cursive-style
 * signature SVGs. Each variant uses a different combination of:
 *   - Slant angle (slight / moderate / steep)
 *   - Letterform style (flowing / compressed / flourished)
 *   - Underline stroke (simple / double / swooping)
 *   - Size and spacing
 *
 * The SVGs are returned as data URLs which can be:
 *   (a) Displayed in the browser for the user to pick one, then
 *   (b) Embedded into the PDF via pdf-lib's embedPng() after
 *       server-side SVG→PNG rasterization (done in buildPacket.ts).
 *
 * For the client-side preview we show the SVG directly.
 * For the PDF we convert to PNG via the /api/signature/rasterize route.
 *
 * WHY SVG TEXT RATHER THAN CANVAS?
 * SVG is serializable to a string — no DOM, no canvas API needed on the
 * server. We can render it in the browser as an <img> src and also send
 * it to the server for rasterization without any browser dependency.
 */

export interface SignatureVariant {
  index: number;
  svgDataUrl: string;  // "data:image/svg+xml;base64,..."
  label: string;       // e.g. "Style 1 — Classic Cursive"
}

/** Configuration per variant */
const VARIANT_CONFIGS = [
  {
    label: "Classic Cursive",
    fontStyle: "italic",
    fontSize: 36,
    letterSpacing: "0.02em",
    transform: "skewX(-8)",
    color: "#0d0d6e",
    underline: "simple",
    scaleX: 1.0,
  },
  {
    label: "Flowing Script",
    fontStyle: "italic",
    fontSize: 40,
    letterSpacing: "-0.01em",
    transform: "skewX(-14)",
    color: "#0a0a50",
    underline: "swooping",
    scaleX: 1.08,
  },
  {
    label: "Bold Executive",
    fontStyle: "italic",
    fontSize: 34,
    letterSpacing: "0.04em",
    transform: "skewX(-5)",
    color: "#1a1a80",
    underline: "double",
    scaleX: 0.95,
  },
  {
    label: "Elegant Formal",
    fontStyle: "italic",
    fontSize: 38,
    letterSpacing: "0.00em",
    transform: "skewX(-11)",
    color: "#0c0c5a",
    underline: "flourish",
    scaleX: 1.04,
  },
  {
    label: "Modern Compact",
    fontStyle: "italic",
    fontSize: 32,
    letterSpacing: "0.06em",
    transform: "skewX(-6)",
    color: "#14147a",
    underline: "simple",
    scaleX: 0.9,
  },
] as const;

function buildUnderlineSVG(
  style: "simple" | "swooping" | "double" | "flourish",
  x: number,
  y: number,
  width: number,
  color: string
): string {
  switch (style) {
    case "simple":
      return `<line x1="${x}" y1="${y}" x2="${x + width}" y2="${y}" stroke="${color}" stroke-width="1.5" opacity="0.8"/>`;
    case "double":
      return `
        <line x1="${x}" y1="${y}" x2="${x + width}" y2="${y}" stroke="${color}" stroke-width="1.5" opacity="0.8"/>
        <line x1="${x}" y1="${y + 4}" x2="${x + width * 0.7}" y2="${y + 4}" stroke="${color}" stroke-width="0.8" opacity="0.5"/>
      `;
    case "swooping":
      return `<path d="M${x},${y} Q${x + width * 0.5},${y + 8} ${x + width},${y - 4}" stroke="${color}" stroke-width="1.5" fill="none" opacity="0.85"/>`;
    case "flourish":
      return `
        <path d="M${x - 10},${y + 2} Q${x + width * 0.3},${y + 10} ${x + width},${y - 2}" stroke="${color}" stroke-width="1.5" fill="none" opacity="0.85"/>
        <path d="M${x + width},${y - 2} Q${x + width + 20},${y - 8} ${x + width + 30},${y - 14}" stroke="${color}" stroke-width="1" fill="none" opacity="0.5"/>
      `;
  }
}

/**
 * Generates a single SVG signature for `variantIndex` using the given
 * name. Returns a `data:image/svg+xml;base64,...` string.
 */
export function generateSignatureSvg(name: string, variantIndex: number): string {
  const cfg = VARIANT_CONFIGS[variantIndex % VARIANT_CONFIGS.length];
  const W = 320;
  const H = 90;

  // Approximate text width for underline sizing (rough estimate)
  const approxTextWidth = Math.min(name.length * cfg.fontSize * 0.45 * cfg.scaleX, W - 20);
  const textX = 16;
  const textY = 58;

  const underlineSvg = buildUnderlineSVG(
    cfg.underline,
    textX - 4,
    textY + 8,
    approxTextWidth + 8,
    cfg.color
  );

  // Use Georgia as the base since it's universally available and has good
  // italic letterforms. The skewX transform adds the signature lean.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="white" opacity="0"/>
  <g transform="${cfg.transform}">
    <text
      x="${textX}"
      y="${textY}"
      font-family="Georgia, 'Times New Roman', serif"
      font-style="${cfg.fontStyle}"
      font-size="${cfg.fontSize}"
      letter-spacing="${cfg.letterSpacing}"
      fill="${cfg.color}"
      opacity="0.92"
    >${escapeXml(name)}</text>
    ${underlineSvg}
  </g>
</svg>`;

  const b64 = Buffer.from(svg).toString("base64");
  return `data:image/svg+xml;base64,${b64}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Generates all 5 signature variants for a name.
 * Used by the wizard's signature picker component.
 */
export function generateAllVariants(name: string): SignatureVariant[] {
  if (!name.trim()) return [];
  return VARIANT_CONFIGS.map((cfg, i) => ({
    index: i,
    svgDataUrl: generateSignatureSvg(name.trim(), i),
    label: cfg.label,
  }));
}

/** Variant config labels — exported for UI display */
export const VARIANT_LABELS = VARIANT_CONFIGS.map((c) => c.label);
