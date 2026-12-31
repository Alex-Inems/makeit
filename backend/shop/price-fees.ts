/** Yangaa keeps 4% of the price the store enters. It is added on top of that price. */
export const YANGAA_FEE_RATE = 0.04;

/** Bachs card collection is 2%, capped at ₦2,000. Transfer is lower, so the card rate covers either method. */
export const BACHS_CARD_RATE = 0.02;
export const BACHS_FEE_CAP_KOBO = 200_000;

export function bachsFeeKobo(chargeKobo: number) {
  const charge = Math.max(0, Math.round(Number(chargeKobo) || 0));
  return Math.min(BACHS_FEE_CAP_KOBO, Math.round(charge * BACHS_CARD_RATE));
}

export function pricedForCustomer(merchantKobo: number, yangaaRate = YANGAA_FEE_RATE) {
  const merchant = Math.max(0, Math.round(Number(merchantKobo) || 0));
  const rate = Number.isFinite(yangaaRate) ? Math.max(0, yangaaRate) : YANGAA_FEE_RATE;
  const yangaa = Math.round(merchant * rate);
  return { merchant, yangaa, bachs: 0, customer: merchant + yangaa };
}

type VariantPrice = { price?: number | null; compare_at_price?: number | null };

export function customerVariantPrices<T extends VariantPrice>(variant: T): T {
  const price = typeof variant.price === "number" ? pricedForCustomer(variant.price).customer : variant.price;
  const compare =
    typeof variant.compare_at_price === "number" ? pricedForCustomer(variant.compare_at_price).customer : variant.compare_at_price;
  return { ...variant, price, compare_at_price: compare };
}

export function customerProductPrices<T>(product: T): T {
  if (!product || typeof product !== "object") return product;
  const row = product as T & { product_variants?: VariantPrice[] | null };
  if (!Array.isArray(row.product_variants)) return product;
  return { ...row, product_variants: row.product_variants.map((variant) => customerVariantPrices(variant)) };
}
