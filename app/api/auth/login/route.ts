import { NextResponse, type NextRequest } from "next/server";
import { normalizeEmail } from "@/lib/auth/account";
import { verifyPassword } from "@/lib/auth/password";
import { ACCOUNT_COOKIE, ACCOUNT_HINT_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { accountCookie, accountHintCookie, signAccountHint, signAccountId } from "@/lib/auth/session";
import { findAccountByEmail } from "@/lib/auth/store";
import { createSupabaseAuthUser, ensureMerchantAccount, toE164Phone } from "@/lib/auth/supabase-bridge";
import { supabaseAuthConfigured } from "@/lib/env";
import { incomingHost } from "@/lib/shop/url";
import { createRouteSupabase } from "@/lib/supabase/route";

type Body = {
  email?: string;
  password?: string;
  phone?: string;
  token?: string;
  mode?: "password" | "email_otp" | "phone_otp" | "verify_email_otp" | "verify_phone_otp";
};

function withAccount(
  response: NextResponse,
  account: { id: string; email: string; first_name: string | null; last_name?: string | null },
  host?: string | null,
) {
  response.cookies.set(ACCOUNT_COOKIE, signAccountId(account.id), accountCookie(host));
  response.cookies.set(
    ACCOUNT_HINT_COOKIE,
    signAccountHint({
      id: account.id,
      email: account.email,
      first_name: account.first_name,
      last_name: account.last_name ?? null,
    }),
    accountHintCookie(host),
  );
  response.cookies.set(SHOP_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}

export async function POST(request: NextRequest) {
  const host = incomingHost(request.headers);
  const body = (await request.json()) as Body;
  const mode = body.mode || "password";
  const email = normalizeEmail(body.email || "");
  const password = String(body.password || "");
  const phone = body.phone ? toE164Phone(body.phone) : "";
  const token = String(body.token || "").trim();

  try {
    if (!supabaseAuthConfigured()) {
      if (!email || !password) {
        return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
      }
      const account = await findAccountByEmail(email);
      if (!account || !(await verifyPassword(password, account.password_hash))) {
        return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
      }
      return withAccount(
        NextResponse.json({ ok: true, account: { id: account.id, email: account.email, first_name: account.first_name } }),
        account,
        host,
      );
    }

    if (mode === "email_otp") {
      if (!email) return NextResponse.json({ error: "Email is required" }, { status: 400 });
      const response = NextResponse.json({ ok: true, sent: true, channel: "email" });
      const supabase = createRouteSupabase(request, response);
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return response;
    }

    if (mode === "phone_otp") {
      if (!phone) return NextResponse.json({ error: "Phone number is required" }, { status: 400 });
      const response = NextResponse.json({ ok: true, sent: true, channel: "phone" });
      const supabase = createRouteSupabase(request, response);
      const { error } = await supabase.auth.signInWithOtp({ phone, options: { shouldCreateUser: true } });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return response;
    }

    if (mode === "verify_email_otp" || mode === "verify_phone_otp") {
      if (mode === "verify_email_otp" && (!email || !token)) {
        return NextResponse.json({ error: "Email and code are required" }, { status: 400 });
      }
      if (mode === "verify_phone_otp" && (!phone || !token)) {
        return NextResponse.json({ error: "Phone and code are required" }, { status: 400 });
      }
      const response = NextResponse.json({ ok: true, account: null as null | object });
      const supabase = createRouteSupabase(request, response);
      const verified =
        mode === "verify_email_otp"
          ? await supabase.auth.verifyOtp({ email, token, type: "email" })
          : await supabase.auth.verifyOtp({ phone, token, type: "sms" });
      if (verified.error || !verified.data.user) {
        return NextResponse.json({ error: verified.error?.message || "Invalid code" }, { status: 401 });
      }
      const user = verified.data.user;
      const account = await ensureMerchantAccount({
        authUserId: user.id,
        email: user.email || email || null,
        phone: user.phone || phone || null,
        firstName: (user.user_metadata?.full_name as string) || null,
      });
      const finalResponse = withAccount(
        NextResponse.json({ ok: true, account: { id: account.id, email: account.email, first_name: account.first_name } }),
        account,
        host,
      );
      for (const cookie of response.cookies.getAll()) {
        finalResponse.cookies.set(cookie);
      }
      return finalResponse;
    }

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const response = NextResponse.json({ ok: true, account: null as null | object });
    const supabase = createRouteSupabase(request, response);
    const signedIn = await supabase.auth.signInWithPassword({ email, password });
    if (!signedIn.error && signedIn.data.user) {
      const account = await ensureMerchantAccount({
        authUserId: signedIn.data.user.id,
        email: signedIn.data.user.email || email,
        phone: signedIn.data.user.phone,
        firstName: (signedIn.data.user.user_metadata?.full_name as string) || null,
      });
      const finalResponse = withAccount(
        NextResponse.json({ ok: true, account: { id: account.id, email: account.email, first_name: account.first_name } }),
        account,
        host,
      );
      for (const cookie of response.cookies.getAll()) {
        finalResponse.cookies.set(cookie);
      }
      return finalResponse;
    }

    const legacy = await findAccountByEmail(email);
    if (legacy && (await verifyPassword(password, legacy.password_hash))) {
      try {
        await createSupabaseAuthUser({ email, password, fullName: legacy.first_name || undefined });
        const retry = await supabase.auth.signInWithPassword({ email, password });
        if (!retry.error && retry.data.user) {
          const account = await ensureMerchantAccount({
            authUserId: retry.data.user.id,
            email,
            firstName: legacy.first_name,
          });
          const finalResponse = withAccount(
            NextResponse.json({ ok: true, account: { id: account.id, email: account.email, first_name: account.first_name } }),
            account,
            host,
          );
          for (const cookie of response.cookies.getAll()) {
            finalResponse.cookies.set(cookie);
          }
          return finalResponse;
        }
      } catch {
        // Cookie-only fallback below.
      }
      return withAccount(
        NextResponse.json({ ok: true, account: { id: legacy.id, email: legacy.email, first_name: legacy.first_name } }),
        legacy,
        host,
      );
    }

    return NextResponse.json({ error: signedIn.error?.message || "Invalid email or password" }, { status: 401 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not log in";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
