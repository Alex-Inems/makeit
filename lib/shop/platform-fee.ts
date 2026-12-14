/** Percentage the platform (main Paystack account) keeps from each marketplace payment. */
export function platformFeePercent() {
  const raw = Number(
    process.env.PAYSTACK_PLATFORM_FEE_PERCENT || process.env.NEXT_PUBLIC_PAYSTACK_PLATFORM_FEE_PERCENT || "2",
  );
  if (!Number.isFinite(raw) || raw < 0) return 2;
  if (raw > 90) return 90;
  return Math.round(raw * 100) / 100;
}

export function platformPaystackPublicKey() {
  return process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY?.trim() || "";
}

export function platformPaystackSecret() {
  return process.env.PAYSTACK_SECRET_KEY?.trim() || "";
}

export function marketplacePaystackReady() {
  return Boolean(platformPaystackSecret() && platformPaystackPublicKey());
}
