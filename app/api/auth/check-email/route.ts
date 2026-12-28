import { NextResponse } from "next/server";
import { findAuthUserByEmail } from "@/lib/auth/auth-users";
import { isValidEmail, normalizeEmail } from "@/lib/auth/email";
import { findAccountByEmail } from "@/lib/auth/store";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: string };
  const email = normalizeEmail(body.email || "");
  if (!isValidEmail(email)) {
    return NextResponse.json({ available: false, error: "Enter a full email, like you@email.com." }, { status: 400 });
  }
  const existing = (await findAccountByEmail(email)) || (await findAuthUserByEmail(email));
  if (existing) {
    return NextResponse.json({
      available: false,
      error: "That email is already registered. Log in instead.",
    });
  }
  return NextResponse.json({ available: true });
}
