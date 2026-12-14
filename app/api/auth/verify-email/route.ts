import { NextResponse, type NextRequest } from "next/server";
import { getAccount } from "@/lib/auth/account";
import {
  getAccountVerification,
  markAccountEmailVerified,
  sendMerchantVerificationEmail,
} from "@/lib/auth/email-verification";
import { supabaseAuthConfigured } from "@/lib/env";
import { createRouteSupabase } from "@/lib/supabase/route";
import { normalizeEmail } from "@/lib/auth/account";

export async function GET() {
  const account = await getAccount();
  if (!account) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const state = await getAccountVerification(account.id);
  return NextResponse.json({
    email: state.email || account.email,
    verified: state.verified,
    authConfigured: supabaseAuthConfigured(),
  });
}

export async function POST(request: NextRequest) {
  const account = await getAccount();
  if (!account) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = (await request.json()) as { action?: string; token?: string; email?: string };
  const action = String(body.action || "send");
  const state = await getAccountVerification(account.id);
  const email = normalizeEmail(body.email || state.email || account.email);

  if (state.verified) {
    return NextResponse.json({ ok: true, verified: true, email });
  }

  try {
    if (action === "send") {
      if (!supabaseAuthConfigured()) {
        // Dev/local without Auth keys: allow verify by acknowledging.
        await markAccountEmailVerified(account.id);
        return NextResponse.json({ ok: true, verified: true, email, note: "Auth not configured — marked verified." });
      }
      await sendMerchantVerificationEmail(email);
      return NextResponse.json({ ok: true, sent: true, email });
    }

    if (action === "confirm") {
      const token = String(body.token || "").trim();
      if (!token) return NextResponse.json({ error: "Enter the code from your email" }, { status: 400 });
      if (!supabaseAuthConfigured()) {
        await markAccountEmailVerified(account.id);
        return NextResponse.json({ ok: true, verified: true, email });
      }
      const response = NextResponse.json({ ok: true, verified: true, email });
      const supabase = createRouteSupabase(request, response);
      const verified = await supabase.auth.verifyOtp({ email, token, type: "email" });
      if (verified.error) {
        const signup = await supabase.auth.verifyOtp({ email, token, type: "signup" });
        if (signup.error || !signup.data.user) {
          return NextResponse.json({ error: verified.error.message || "Invalid or expired code" }, { status: 400 });
        }
      }
      await markAccountEmailVerified(account.id);
      const finalResponse = NextResponse.json({ ok: true, verified: true, email });
      for (const cookie of response.cookies.getAll()) finalResponse.cookies.set(cookie);
      return finalResponse;
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not verify email";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
