/** Percentage the platform keeps from each marketplace payment. */
export function platformFeePercent() {
  const raw = Number(
    process.env.BACHS_PLATFORM_FEE_PERCENT ||
      process.env.PAYSTACK_PLATFORM_FEE_PERCENT ||
      process.env.NEXT_PUBLIC_PAYSTACK_PLATFORM_FEE_PERCENT ||
      "5",
  );
  if (!Number.isFinite(raw) || raw < 0) return 5;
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
