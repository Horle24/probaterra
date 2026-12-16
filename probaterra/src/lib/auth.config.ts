import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js config. Middleware runs in the Edge runtime, which
 * does not support Node.js built-ins (fs, path, etc.) — so this config
 * must NOT import anything that touches our file-based user store
 * (see src/lib/db/store.ts) or bcrypt.
 *
 * This file only defines the parts needed to read/validate a session JWT
 * (pages, callbacks). The actual Credentials provider with its
 * `authorize()` callback — which DOES need Node APIs — lives in
 * src/lib/auth.ts and is only loaded by the Node-runtime API route.
 */
export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [], // populated in src/lib/auth.ts (Node runtime only)
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
};
