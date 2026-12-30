import { NextResponse, type NextRequest } from "next/server";
import { normalizeEmail } from "@/lib/auth/account";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import { shopCookie } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/password";
import { shopIdAfterLogin } from "@/lib/auth/after-login";
import { findAuthUserByEmail } from "@/lib/auth/auth-users";
import { findAccountByEmail, findAccountById } from "@/lib/auth/store";
import { createSupabaseAuthUser, ensureMerchantAccount, toE164Phone } from "@/lib/auth/supabase-bridge";
import { supabaseAuthConfigured } from "@/lib/env";
import { incomingHost } from "@/lib/shop/url";
import { copyResponseCookies, createRouteSupabase } from "@/lib/supabase/route";

type Body = {
  email?: string;
  password?: string;
  phone?: string;
  token?: string;
  mode?: "password" | "email_otp" | "phone_otp" | "verify_email_otp" | "verify_phone_otp";
};

async function finishLogin(
  jar: NextResponse,
  account: { id: string; email: string; first_name: string | null },
  host?: string | null,
) {
  const response = NextResponse.json({
    ok: true,
    account: { id: account.id, email: account.email, first_name: account.first_name },
  });
  copyResponseCookies(jar, response);
  const saved = await findAccountById(account.id);
  if (!saved) {
    return NextResponse.json({ error: "Could not save this account. Try again." }, { status: 500 });
  }
  const shopId = await shopIdAfterLogin(saved.id);
  if (shopId) {
    response.cookies.set(SHOP_COOKIE, shopId, shopCookie(host));
  } else {
    response.cookies.set(SHOP_COOKIE, "", { ...shopCookie(host), maxAge: 0 });
  }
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

  if (!supabaseAuthConfigured()) {
    return NextResponse.json(
      { error: "Supabase Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY." },
      { status: 503 },
    );
  }

  try {
    if (mode === "email_otp") {
      if (!email) return NextResponse.json({ error: "Email is required" }, { status: 400 });
      const { WAITLIST_LAUNCH } = await import("@/lib/platform/waitlist-launch");
      if (WAITLIST_LAUNCH && !(await findAccountByEmail(email))) {
        return NextResponse.json({ error: "Yangaa is in waitlist. Join at /waitlist.", waitlist: true }, { status: 403 });
      }
      if (!(await findAccountByEmail(email)) && !(await findAuthUserByEmail(email))) {
        return NextResponse.json({ error: "No account found. Register instead." }, { status: 404 });
      }
      const response = NextResponse.json({ ok: true, sent: true, channel: "email" });
      const supabase = createRouteSupabase(request, response);
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return response;
    }

    if (mode === "phone_otp") {
      if (!phone) return NextResponse.json({ error: "Phone number is required" }, { status: 400 });
      const response = NextResponse.json({ ok: true, sent: true, channel: "phone" });
      const supabase = createRouteSupabase(request, response);
      const { error } = await supabase.auth.signInWithOtp({ phone, options: { shouldCreateUser: false } });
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
      const jar = NextResponse.json({ ok: true });
      const supabase = createRouteSupabase(request, jar);
      const verified =
        mode === "verify_email_otp"
          ? await supabase.auth.verifyOtp({ email, token, type: "email" })
          : await supabase.auth.verifyOtp({ phone, token, type: "sms" });
      if (verified.error || !verified.data.user) {
        return NextResponse.json({ error: verified.error?.message || "Invalid code" }, { status: 401 });
      }
      const user = verified.data.user;
      const loginEmail = normalizeEmail(user.email || email || "");
      const { WAITLIST_LAUNCH } = await import("@/lib/platform/waitlist-launch");
      if (WAITLIST_LAUNCH && loginEmail && !(await findAccountByEmail(loginEmail))) {
        return NextResponse.json({ error: "Yangaa is in waitlist. Join at /waitlist.", waitlist: true }, { status: 403 });
      }
      if (loginEmail && !(await findAccountByEmail(loginEmail)) && !(await findAuthUserByEmail(loginEmail))) {
        return NextResponse.json({ error: "No account found. Register instead." }, { status: 404 });
      }
      const account = await ensureMerchantAccount({
        authUserId: user.id,
        email: user.email || email || null,
        phone: user.phone || phone || null,
        firstName: (user.user_metadata?.full_name as string) || null,
      });
      return await finishLogin(jar, { id: account.id, email: account.email, first_name: account.first_name }, host);
    }

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const existing = await findAccountByEmail(email);
    const { WAITLIST_LAUNCH } = await import("@/lib/platform/waitlist-launch");
    if (WAITLIST_LAUNCH && !existing) {
      return NextResponse.json({ error: "Yangaa is in waitlist. Join at /waitlist.", waitlist: true }, { status: 403 });
    }
    if (!existing && !(await findAuthUserByEmail(email))) {
      return NextResponse.json({ error: "No account found. Register instead." }, { status: 404 });
    }

    const jar = NextResponse.json({ ok: true });
    const supabase = createRouteSupabase(request, jar);
    const signedIn = await supabase.auth.signInWithPassword({ email, password });
    if (!signedIn.error && signedIn.data.user) {
      const account = await ensureMerchantAccount({
        authUserId: signedIn.data.user.id,
        email: signedIn.data.user.email || email,
        phone: signedIn.data.user.phone,
        firstName: (signedIn.data.user.user_metadata?.full_name as string) || null,
      });
      return await finishLogin(jar, { id: account.id, email: account.email, first_name: account.first_name }, host);
    }

    // One-time migrate: old password_hash accounts → Supabase, then sign in.
    const legacy = existing;
    if (legacy && (await verifyPassword(password, legacy.password_hash))) {
      try {
        await createSupabaseAuthUser({
          email,
          password,
          fullName: legacy.first_name || undefined,
          emailConfirm: true,
        });
        const retry = await supabase.auth.signInWithPassword({ email, password });
        if (!retry.error && retry.data.user) {
          const account = await ensureMerchantAccount({
            authUserId: retry.data.user.id,
            email,
            firstName: legacy.first_name,
          });
          return await finishLogin(jar, { id: account.id, email: account.email, first_name: account.first_name }, host);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not migrate login";
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }

    return NextResponse.json({ error: signedIn.error?.message || "Invalid email or password" }, { status: 401 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not log in";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
