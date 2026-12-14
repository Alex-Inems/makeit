import "server-only";

export type PaystackVerifyResult =
  | { ok: true; amount: number; currency: string; reference: string; status: string }
  | { ok: false; error: string };

/** Verify a Paystack transaction reference with the secret key. */
export async function verifyPaystackReference(
  secretKey: string,
  reference: string,
): Promise<PaystackVerifyResult> {
  const ref = reference.trim();
  if (!secretKey.trim() || !ref) {
    return { ok: false, error: "Payment verification is not configured." };
  }
  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`, {
    headers: { Authorization: `Bearer ${secretKey.trim()}` },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    message?: string;
    data?: { status?: string; amount?: number; currency?: string; reference?: string };
  };
  if (!res.ok || !json.status || !json.data) {
    return { ok: false, error: json.message || "Could not verify payment." };
  }
  if (String(json.data.status).toLowerCase() !== "success") {
    return { ok: false, error: "Payment was not successful." };
  }
  return {
    ok: true,
    amount: Number(json.data.amount || 0),
    currency: String(json.data.currency || "NGN"),
    reference: String(json.data.reference || ref),
    status: String(json.data.status),
  };
}
