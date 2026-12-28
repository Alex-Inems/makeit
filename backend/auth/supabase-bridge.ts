import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeEmail } from "@/lib/auth/account";
import { createAccount, findAccountByEmail, findAccountById } from "@/lib/auth/store";
import { hashPassword } from "@/lib/auth/password";

function digitsPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return value.trim();
  // Already E.164-ish international (onboarding sends dial+national).
  if (value.trim().startsWith("+") && digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  if (digits.length >= 11 && digits.length <= 15 && !digits.startsWith("0")) return `+${digits}`;
  // Legacy Nigeria local formats.
  if (digits.length === 11 && digits.startsWith("0")) return `+234${digits.slice(1)}`;
  if (digits.length === 13 && digits.startsWith("234")) return `+${digits}`;
  if (digits.length === 10) return `+234${digits}`;
  return value.trim();
}

export function toE164Phone(value: string) {
  return digitsPhone(value);
}

export async function ensureMerchantAccount(input: {
  authUserId: string;
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
}) {
  const email = normalizeEmail(input.email || "");
  const phone = input.phone ? toE164Phone(input.phone) : "";
  const db = supabaseAdmin();
  const { shopIdsForAccount } = await import("@/lib/auth/store");

  const { data: byAuth } = await db
    .from("accounts")
    .select("id, email, first_name, last_name, password_hash, auth_user_id, phone")
    .eq("auth_user_id", input.authUserId)
    .maybeSingle();
  const existing = email ? await findAccountByEmail(email) : null;

  if (byAuth && existing && byAuth.id !== existing.id) {
    const [authShops, emailShops] = await Promise.all([shopIdsForAccount(byAuth.id), shopIdsForAccount(existing.id)]);
    const emailOwnsShops = emailShops.length > 0;
    const authOwnsShops = authShops.length > 0;
    if (emailOwnsShops && !authOwnsShops) {
      const { data: current } = await db.from("accounts").select("phone").eq("id", existing.id).maybeSingle();
      const nextPhone = phone || (current?.phone as string | null) || byAuth.phone || null;
      await db.from("accounts").update({ auth_user_id: null }).eq("id", byAuth.id);
      await db
        .from("accounts")
        .update({
          auth_user_id: input.authUserId,
          phone: nextPhone,
          first_name: input.firstName || existing.first_name,
        })
        .eq("id", existing.id);
      return { ...existing, auth_user_id: input.authUserId, phone: nextPhone };
    }
  }

  if (byAuth) return byAuth;

  if (existing) {
    const { data: current } = await db.from("accounts").select("phone").eq("id", existing.id).maybeSingle();
    const nextPhone = phone || (current?.phone as string | null) || null;
    await db
      .from("accounts")
      .update({
        auth_user_id: input.authUserId,
        phone: nextPhone,
        first_name: input.firstName || existing.first_name,
      })
      .eq("id", existing.id);
    return { ...existing, auth_user_id: input.authUserId, phone: nextPhone };
  }

  if (!email) {
    throw new Error("An email is required for merchant accounts");
  }

  const account = await createAccount({
    email,
    password_hash: await hashPassword(`supabase:${input.authUserId}`),
    first_name: input.firstName || null,
  });
  await db
    .from("accounts")
    .update({ auth_user_id: input.authUserId, phone: phone || null })
    .eq("id", account.id);
  return { ...account, auth_user_id: input.authUserId, phone: phone || null };
}

export async function ensureShopCustomer(input: {
  shopId: string;
  authUserId: string;
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}) {
  const email = normalizeEmail(input.email || "");
  const phone = input.phone ? toE164Phone(input.phone) : "";
  const db = supabaseAdmin();

  const { data: byAuth } = await db
    .from("customers")
    .select("id, email, phone, first_name, last_name, auth_user_id")
    .eq("shop_id", input.shopId)
    .eq("auth_user_id", input.authUserId)
    .maybeSingle();
  if (byAuth) return byAuth;

  if (email) {
    const { data: byEmail } = await db
      .from("customers")
      .select("id, email, phone, first_name, last_name, auth_user_id")
      .eq("shop_id", input.shopId)
      .eq("email", email)
      .maybeSingle();
    if (byEmail) {
      const { data } = await db
        .from("customers")
        .update({
          auth_user_id: input.authUserId,
          phone: phone || byEmail.phone,
          first_name: input.firstName || byEmail.first_name,
          last_name: input.lastName || byEmail.last_name,
          updated_at: new Date().toISOString(),
        })
        .eq("id", byEmail.id)
        .select("id, email, phone, first_name, last_name, auth_user_id")
        .single();
      return data;
    }
  }

  if (phone) {
    const { data: byPhone } = await db
      .from("customers")
      .select("id, email, phone, first_name, last_name, auth_user_id")
      .eq("shop_id", input.shopId)
      .eq("phone", phone)
      .maybeSingle();
    if (byPhone) {
      const { data } = await db
        .from("customers")
        .update({
          auth_user_id: input.authUserId,
          email: email || byPhone.email,
          first_name: input.firstName || byPhone.first_name,
          last_name: input.lastName || byPhone.last_name,
          updated_at: new Date().toISOString(),
        })
        .eq("id", byPhone.id)
        .select("id, email, phone, first_name, last_name, auth_user_id")
        .single();
      return data;
    }
  }

  const syntheticEmail = email || `${phone.replace(/\D/g, "") || input.authUserId.slice(0, 8)}@customers.local`;
  const { data, error } = await db
    .from("customers")
    .insert({
      shop_id: input.shopId,
      email: syntheticEmail,
      phone: phone || null,
      first_name: input.firstName || null,
      last_name: input.lastName || null,
      auth_user_id: input.authUserId,
      state: "enabled",
    })
    .select("id, email, phone, first_name, last_name, auth_user_id")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function linkLegacyMerchantToAuth(email: string, password: string, authUserId: string) {
  const account = await findAccountByEmail(email);
  if (!account) return null;
  await supabaseAdmin()
    .from("accounts")
    .update({ auth_user_id: authUserId })
    .eq("id", account.id);
  return findAccountById(account.id);
}

export async function createSupabaseAuthUser(input: {
  email: string;
  password: string;
  phone?: string;
  fullName?: string;
  /** New merchants verify email before selling; keep false. */
  emailConfirm?: boolean;
}) {
  const admin = supabaseAdmin();
  // Skip phone on Auth user — WhatsApp lives on the shop. Phone on Auth often collides ("already registered").
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: input.emailConfirm === true,
    user_metadata: { full_name: input.fullName || "", role: "merchant" },
  });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("already") || message.includes("registered")) {
      const { data: listed } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const found = listed?.users?.find((user) => normalizeEmail(user.email || "") === normalizeEmail(input.email));
      if (found) return found;
    }
    throw new Error(error.message);
  }
  return data.user;
}
