import "server-only";

import type { User } from "@supabase/supabase-js";
import { findAuthUserByEmail } from "@/lib/auth/auth-users";
import { normalizeEmail } from "@/lib/auth/email";
import { markAccountEmailVerified } from "@/lib/auth/email-verification";
import { findAccountByEmail, findAccountById } from "@/lib/auth/store";
import { ensureMerchantAccount } from "@/lib/auth/supabase-bridge";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function ensureGoogleAuthUser(input: {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  intent?: "login" | "signup";
}) {
  const email = normalizeEmail(input.email);
  const intent = input.intent === "signup" ? "signup" : "login";
  const existing = await findAccountByEmail(email);
  const { WAITLIST_LAUNCH } = await import("@/lib/platform/waitlist-launch");
  if (WAITLIST_LAUNCH && !existing) {
    throw new Error("Yangaa is in waitlist. Join at /waitlist.");
  }
  const authUser = existing ? null : await findAuthUserByEmail(email);
  if (intent === "login" && !existing && !authUser) {
    throw new Error("No account found. Register instead.");
  }
  if (intent === "signup" && (existing || authUser)) {
    throw new Error("That email is already registered. Log in instead.");
  }
  const admin = supabaseAdmin();
  const fullName = [input.firstName, input.lastName].filter(Boolean).join(" ").trim();
  let user: User | null = await findAuthUserByEmail(email);
  if (!user) {
    const created = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        given_name: input.firstName || "",
        family_name: input.lastName || "",
        role: "merchant",
      },
    });
    user = created.data.user ?? null;
    if (created.error) {
      const message = created.error.message.toLowerCase();
      if (!message.includes("already") && !message.includes("registered")) {
        throw new Error(created.error.message);
      }
      user = await findAuthUserByEmail(email);
    }
  }
  if (!user) throw new Error("Could not save this Google account");

  if (fullName && user.user_metadata?.full_name !== fullName) {
    await admin.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        full_name: fullName,
        given_name: input.firstName || user.user_metadata?.given_name || "",
        family_name: input.lastName || user.user_metadata?.family_name || "",
        role: "merchant",
      },
    });
  }

  const account = await ensureMerchantAccount({
    authUserId: user.id,
    email,
    firstName: input.firstName || (user.user_metadata?.full_name as string) || null,
  });
  await markAccountEmailVerified(account.id);
  const saved = await confirmMerchantAccountSaved(account.id, email);
  return { user, account: saved };
}

export async function confirmMerchantAccountSaved(accountId: string, email: string) {
  const saved = (await findAccountById(accountId)) || (email ? await findAccountByEmail(email) : null);
  if (!saved) throw new Error("Could not save this account. Try again.");
  return saved;
}

export async function createGoogleAuthSession(email: string) {
  const admin = supabaseAdmin();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: normalizeEmail(email),
  });
  if (error || !data.properties?.hashed_token) {
    throw new Error(error?.message || "Could not start the Google session");
  }
  return data.properties.hashed_token;
}
