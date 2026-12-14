import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { normalizeEmail } from "@/lib/shop/customer-auth";
import { supabaseAuthConfigured } from "@/lib/env";
import { ensureShopCustomer } from "@/lib/auth/supabase-bridge";

export type SignedInCustomer = {
  id: string;
  email: string;
  phone: string | null;
  first_name: string | null;
  last_name: string | null;
};

/** Checkout always requires a signed-in shopper. */
export async function requireCheckoutCustomer(shopId: string): Promise<SignedInCustomer | null> {
  if (supabaseAuthConfigured()) {
    try {
      const { createServerSupabase } = await import("@/lib/supabase/server");
      const supabase = await createServerSupabase();
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const customer = await ensureShopCustomer({
          shopId,
          authUserId: data.user.id,
          email: data.user.email,
          phone: data.user.phone,
          firstName: (data.user.user_metadata?.first_name as string) || null,
          lastName: (data.user.user_metadata?.last_name as string) || null,
        });
        if (customer?.id && customer.email) {
          return {
            id: customer.id,
            email: String(customer.email),
            phone: customer.phone ? String(customer.phone) : null,
            first_name: customer.first_name ? String(customer.first_name) : null,
            last_name: customer.last_name ? String(customer.last_name) : null,
          };
        }
      }
    } catch {
      // Fall through to email cookie.
    }
  }

  const email = normalizeEmail((await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value || "");
  if (!email) return null;
  const { data } = await supabaseAdmin()
    .from("customers")
    .select("id, email, phone, first_name, last_name, auth_user_id")
    .eq("shop_id", shopId)
    .eq("email", email)
    .maybeSingle();
  if (!data?.id) return null;
  // Prefer customers who completed auth; still allow email-cookie sessions after OTP/password.
  return {
    id: data.id,
    email: String(data.email),
    phone: data.phone ? String(data.phone) : null,
    first_name: data.first_name ? String(data.first_name) : null,
    last_name: data.last_name ? String(data.last_name) : null,
  };
}
