import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getUserByEmail } from "@/lib/db/store";
import { authConfig } from "@/lib/auth.config";

/**
 * Full Auth.js (NextAuth v5) configuration, used anywhere that runs in
 * the Node.js runtime (API routes, Server Components, Server Actions).
 * Extends the Edge-safe `authConfig` with the Credentials provider,
 * which needs bcrypt + our file-based user store — both Node-only.
 *
 * Do NOT import this file from middleware.ts — use src/lib/auth.config.ts
 * there instead, or the Edge bundle will break on Node built-ins.
 */
export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;

        if (!email || !password) return null;

        const user = await getUserByEmail(email);
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
  ],
});
