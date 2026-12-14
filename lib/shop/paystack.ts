import "server-only";
import { configuredAppDomain } from "@/lib/shop/url";

export {
  orderIdFromPaystackReference,
  verifyLegacyPaystackSignature,
  verifyPaystackWebhookSignature,
} from "@/lib/shop/paystack-sig";

export type PaystackVerifyResult =
  | { ok: true; amount: number; currency: string; reference: string; status: string; metadata?: Record<string, unknown> }
  | { ok: false; error: string };

/** Public URLs to paste into Paystack → Developers → API configuration. */
export function paystackDashboardUrls(origin?: string) {
  const base = (origin || publicAppOrigin()).replace(/\/$/, "");
  return {
    webhook_url: `${base}/api/paystack/webhook`,
    callback_url: `${base}/payment-success`,
  };
}

export function publicAppOrigin() {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const domain = configuredAppDomain();
  if (domain) return `https://${domain}`;
  return "http://localhost:3000";
}

export function envPaystackWebhookSecrets(): string[] {
  return [process.env.PAYSTACK_WEBHOOK_SECRET, process.env.PAYSTACK_WEBHOOK_SECRET_PREVIOUS]
    .map((value) => value?.trim() || "")
    .filter(Boolean);
}

/** Verify a Paystack transaction reference with the secret or restricted key. */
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
    data?: {
      status?: string;
      amount?: number;
      currency?: string;
      reference?: string;
      metadata?: Record<string, unknown>;
    };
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
    metadata: json.data.metadata && typeof json.data.metadata === "object" ? json.data.metadata : undefined,
  };
}
