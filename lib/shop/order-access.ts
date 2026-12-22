import { cookies } from "next/headers";
import { requireCheckoutCustomer } from "@/lib/shop/checkout-auth";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { normalizeEmail } from "@/lib/shop/customer-auth";

/** Shopper can read/pay an order when the email cookie or signed-in account matches. */
export async function canAccessStorefrontOrder(shopId: string, orderEmail: string | null | undefined) {
  const expected = normalizeEmail(String(orderEmail || ""));
  if (!expected) return false;
  const cookieEmail = normalizeEmail((await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value || "");
  if (cookieEmail && cookieEmail === expected) return true;
  const customer = await requireCheckoutCustomer(shopId);
  return Boolean(customer?.email && normalizeEmail(customer.email) === expected);
}
