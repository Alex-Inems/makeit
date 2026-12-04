import { NextResponse } from "next/server";
import { normalizeEmail } from "@/lib/auth/account";
import { hashPassword } from "@/lib/auth/password";
import { ACCOUNT_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { accountCookie, signAccountId } from "@/lib/auth/session";
import { createAccount } from "@/lib/auth/store";

export async function POST(request: Request) {
  const body = (await request.json()) as { email?: string; password?: string; first_name?: string };
  const email = normalizeEmail(body.email || "");
  const password = String(body.password || "");
  const firstName = String(body.first_name || "").trim() || null;
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }
  try {
    const account = await createAccount({ email, password_hash: await hashPassword(password), first_name: firstName });
    const response = NextResponse.json(
      { ok: true, account: { id: account.id, email: account.email, first_name: account.first_name } },
      { status: 201 },
    );
    response.cookies.set(ACCOUNT_COOKIE, signAccountId(account.id), accountCookie());
    response.cookies.set(SHOP_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create account";
    const status = message.includes("already exists") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
