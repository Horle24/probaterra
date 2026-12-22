import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createUser, getUserByEmail } from "@/lib/db/store";
import { generateId } from "@/lib/utils";
import { User } from "@/lib/types";

/**
 * POST /api/auth/register
 * Creates a new lawyer/firm account. Passwords are hashed with bcrypt
 * before being written to the file-based user store — the plaintext
 * password is never persisted or logged.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const firm = typeof body?.firm === "string" ? body.firm.trim() : "";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ error: "Enter your name." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user: User = {
      id: generateId("user"),
      email,
      passwordHash,
      name,
      firm: firm || undefined,
      createdAt: new Date().toISOString(),
    };

    await createUser(user);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Registration failed:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
