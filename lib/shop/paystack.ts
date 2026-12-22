import "server-only";
import { canonicalPublicOrigin, configuredAppDomain } from "@/lib/shop/url";
import type { ShopPayments } from "@/lib/shop/payments";

export {
  checkoutPaystackReference,
  orderIdFromPaystackReference,
  paystackReferencesFromNote,
  verifyLegacyPaystackSignature,
  verifyPaystackWebhookSignature,
} from "@/lib/shop/paystack-sig";

export type PaystackLookupResult = {
  found: boolean;
  ok: boolean;
  amount: number;
  currency: string;
  reference: string;
  status: string;
  metadata?: Record<string, unknown>;
  error?: string;
};

export type PaystackVerifyResult =
  | { ok: true; amount: number; currency: string; reference: string; status: string; metadata?: Record<string, unknown> }
  | { ok: false; error: string };

/** Marketplace charges land on the platform account even if a store saved its own keys. */
export function paystackVerificationSecret(pay: Pick<ShopPayments, "paystack_secret_key" | "paystack_subaccount_code">) {
  const platform = process.env.PAYSTACK_SECRET_KEY?.trim() || "";
  if (pay.paystack_subaccount_code?.trim() && platform) return platform;
  return pay.paystack_secret_key?.trim() || platform;
}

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
  if (explicit) return canonicalPublicOrigin(explicit);
  const domain = configuredAppDomain();
  if (domain) return canonicalPublicOrigin(`https://${domain}`);
  return "http://localhost:3000";
}

export function envPaystackWebhookSecrets(): string[] {
  return [process.env.PAYSTACK_WEBHOOK_SECRET, process.env.PAYSTACK_WEBHOOK_SECRET_PREVIOUS]
    .map((value) => value?.trim() || "")
    .filter(Boolean);
}

/** Look up a Paystack reference without requiring a successful charge. */
export async function lookupPaystackReference(
  secretKey: string,
  reference: string,
): Promise<PaystackLookupResult> {
  const ref = reference.trim();
  if (!secretKey.trim() || !ref) {
    return {
      found: false,
      ok: false,
      amount: 0,
      currency: "NGN",
      reference: ref,
      status: "",
      error: "Payment verification is not configured.",
    };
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
    return {
      found: false,
      ok: false,
      amount: 0,
      currency: "NGN",
      reference: ref,
      status: "",
      error: json.message || "Could not verify payment.",
    };
  }
  const status = String(json.data.status || "").toLowerCase();
  return {
    found: true,
    ok: status === "success",
    amount: Number(json.data.amount || 0),
    currency: String(json.data.currency || "NGN"),
    reference: String(json.data.reference || ref),
    status,
    metadata: json.data.metadata && typeof json.data.metadata === "object" ? json.data.metadata : undefined,
    error: status === "success" ? undefined : "Payment was not successful.",
  };
}

/** Verify a Paystack transaction reference with the secret or restricted key. */
export async function verifyPaystackReference(
  secretKey: string,
  reference: string,
): Promise<PaystackVerifyResult> {
  const lookup = await lookupPaystackReference(secretKey, reference);
  if (!lookup.ok) return { ok: false, error: lookup.error || "Could not verify payment." };
  return {
    ok: true,
    amount: lookup.amount,
    currency: lookup.currency,
    reference: lookup.reference,
    status: lookup.status,
    metadata: lookup.metadata,
  };
}
