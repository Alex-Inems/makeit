import "server-only";

import type { User } from "@supabase/supabase-js";
import { normalizeEmail } from "@/lib/auth/email";
import { markAccountEmailVerified } from "@/lib/auth/email-verification";
import { ensureMerchantAccount } from "@/lib/auth/supabase-bridge";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function findAuthUserByEmail(email: string) {
  const admin = supabaseAdmin();
  const wanted = normalizeEmail(email);
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const found = data.users.find((user) => normalizeEmail(user.email || "") === wanted);
    if (found) return found;
    if ((data.users?.length ?? 0) < 200) break;
  }
  return null;
}

export async function ensureGoogleAuthUser(input: {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}) {
  const email = normalizeEmail(input.email);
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
  return { user, account };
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
