import { NextResponse } from "next/server";
import { normalizeEmail } from "@/lib/auth/account";
import { verifyPassword } from "@/lib/auth/password";
import { ACCOUNT_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { accountCookie, signAccountId } from "@/lib/auth/session";
import { findAccountByEmail } from "@/lib/auth/store";

export async function POST(request: Request) {
  const body = (await request.json()) as { email?: string; password?: string };
  const email = normalizeEmail(body.email || "");
  const password = String(body.password || "");
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }
  try {
    const account = await findAccountByEmail(email);
    if (!account || !(await verifyPassword(password, account.password_hash))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true, account: { id: account.id, email: account.email, first_name: account.first_name } });
    response.cookies.set(ACCOUNT_COOKIE, signAccountId(account.id), accountCookie());
    response.cookies.set(SHOP_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not log in";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
