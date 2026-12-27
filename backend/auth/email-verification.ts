import { getAccount } from "@/lib/auth/account";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseAuthConfigured } from "@/lib/env";

export async function getAccountVerification(accountId: string) {
  const { data, error } = await supabaseAdmin()
    .from("accounts")
    .select("id, email, email_verified_at, auth_user_id")
    .eq("id", accountId)
    .maybeSingle();
  // Missing column / pre-migration / lookup miss → don't block selling or log anyone out.
  if (error) {
    const message = String(error.message || "").toLowerCase();
    if (message.includes("email_verified_at") || message.includes("schema cache") || message.includes("does not exist")) {
      const { data: basic } = await supabaseAdmin().from("accounts").select("id, email").eq("id", accountId).maybeSingle();
      return { verified: true, email: String(basic?.email || ""), email_verified_at: null as string | null };
    }
    return { verified: true, email: "", email_verified_at: null as string | null };
  }
  if (!data) return { verified: true, email: "", email_verified_at: null as string | null };
  return {
    verified: Boolean(data.email_verified_at),
    email: String(data.email || ""),
    email_verified_at: data.email_verified_at ? String(data.email_verified_at) : null,
    auth_user_id: data.auth_user_id ? String(data.auth_user_id) : null,
  };
}

export async function requireEmailVerifiedForSelling() {
  const account = await getAccount();
  if (!account) return { ok: false as const, status: 401, error: "Sign in required" };
  // No Supabase Auth → nothing to verify; let merchants publish.
  if (!supabaseAuthConfigured()) {
    return {
      ok: true as const,
      account,
      state: { verified: true, email: account.email, email_verified_at: null as string | null },
    };
  }
  const state = await getAccountVerification(account.id);
  if (state.verified) return { ok: true as const, account, state };
  // Signed up before Auth was wired (no auth_user_id) — unblock and mark verified.
  if (!state.auth_user_id) {
    await markAccountEmailVerified(account.id);
    return {
      ok: true as const,
      account,
      state: { ...state, verified: true, email_verified_at: new Date().toISOString() },
    };
  }
  return {
    ok: false as const,
    status: 403,
    error: "Verify your email before you can start selling.",
    account,
    state,
  };
}

export async function markAccountEmailVerified(accountId: string) {
  await supabaseAdmin()
    .from("accounts")
    .update({ email_verified_at: new Date().toISOString() })
    .eq("id", accountId);
}

export async function sendMerchantVerificationEmail(email: string) {
  if (!supabaseAuthConfigured()) {
    throw new Error("Supabase Auth is not configured");
  }
  const { createServerSupabase } = await import("@/lib/supabase/server");
  const supabase = await createServerSupabase();
  const origin = process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: origin ? { emailRedirectTo: `${origin.replace(/\/$/, "")}/dashboard/verify-email` } : undefined,
  });
  if (error) {
    // Fallback: OTP email for users who already exist.
    const otp = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    if (otp.error) throw new Error(error.message || otp.error.message);
  }
}
