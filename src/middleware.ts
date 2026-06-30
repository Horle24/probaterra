import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

/**
 * Protects the wizard, the saved-cases dashboard, and the document/
 * checkout/OCR API routes behind login. The landing page ("/") and the
 * login/register pages stay public.
 *
 * Uses the Edge-safe `authConfig` (no Node.js built-ins) rather than the
 * full auth.ts — middleware runs in the Edge runtime and cannot load our
 * file-based store or bcrypt.
 */
const { auth } = NextAuth(authConfig);

const PROTECTED_PAGE_PREFIXES = ["/wizard", "/cases"];
const PROTECTED_API_PREFIXES = [
  "/api/documents",
  "/api/ocr",
  "/api/checkout",
  "/api/cases",
];

export default auth((req: NextRequest & { auth?: unknown }) => {
  const { pathname } = req.nextUrl;

  const isProtectedPage = PROTECTED_PAGE_PREFIXES.some((p) => pathname.startsWith(p));
  const isProtectedApi = PROTECTED_API_PREFIXES.some((p) => pathname.startsWith(p));

  if (!req.auth && isProtectedPage) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!req.auth && isProtectedApi) {
    return NextResponse.json({ error: "Unauthorized — please log in." }, { status: 401 });
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/wizard/:path*", "/cases/:path*", "/api/documents/:path*", "/api/ocr/:path*", "/api/checkout/:path*", "/api/cases/:path*"],
};
