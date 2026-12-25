/**
 * Offer lines for the store banner. Safe to import from client components.
 * Checkout method names come from backend/shop/payments so the banner matches the cart.
 */
import { checkoutMethods, normalizeMethod, paymentLabel, type PaymentMethodId } from "@/lib/shop/payments";
import type { StoreBrand } from "./model";

export const OFFER_RETURNS = "Easy returns within 14 days";

export function offerLines(brand: Pick<StoreBrand, "payments" | "pay" | "city">) {
  const methods = checkoutMethods(
    (brand.payments || []).map(normalizeMethod).filter(Boolean) as PaymentMethodId[],
    brand.pay,
  ).map(paymentLabel);
  const pay = methods.includes("Pay on delivery")
    ? "Pay on delivery available"
    : methods[0]
      ? `${methods[0]} available`
      : "Secure checkout";
  const delivery = brand.city ? `Delivery from ${brand.city}` : "Fast delivery";
  return [delivery, pay, OFFER_RETURNS];
}
