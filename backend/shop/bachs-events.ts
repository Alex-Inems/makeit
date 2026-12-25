/** Pure webhook and idempotency helpers used by Bachs handlers and unit tests. */

export function webhookAlreadyProcessed(status?: string | null) {
  return String(status || "") === "processed";
}

export function isClosedPaymentStatus(financialStatus?: string | null) {
  const status = String(financialStatus || "").toLowerCase();
  return status === "refunded" || status === "voided" || status === "cancelled";
}

export function reuseIdempotencyKey(existing: string | null | undefined, fallback: string) {
  const key = String(existing || "").trim();
  return key || fallback;
}

export function shouldSkipLatePaidOverwrite(financialStatus?: string | null) {
  return isClosedPaymentStatus(financialStatus);
}
