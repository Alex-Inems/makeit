import {
  envPaystackWebhookSecrets,
  verifyLegacyPaystackSignature,
  verifyPaystackWebhookSignature,
} from "@/lib/shop/paystack";
import { fulfillPaystackReference } from "@/lib/shop/paystack-fulfill";

/**
 * Paystack dashboard webhook URL.
 * Paste https://{your-domain}/api/paystack/webhook under Developers → API configuration.
 *
 * Signing secret (whsec_) is optional. Without it we still accept events and
 * confirm each charge via Paystack's verify API (works with sk_ or rk_ keys).
 * (No `runtime` export — Cache Components uses Node by default and rejects the segment config.)
 */
export async function POST(request: Request) {
  const raw = Buffer.from(await request.arrayBuffer());
  const paystackSignature = request.headers.get("paystack-signature");
  const legacySignature = request.headers.get("x-paystack-signature");

  const webhookSecrets = envPaystackWebhookSecrets();
  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim() || "";

  let authentic = false;
  if (paystackSignature && webhookSecrets.length) {
    authentic = verifyPaystackWebhookSignature(raw, paystackSignature, webhookSecrets);
  }
  if (!authentic && legacySignature && secretKey) {
    authentic = verifyLegacyPaystackSignature(raw, legacySignature, [secretKey]);
  }

  // Strict only when a webhook signing secret is configured.
  // Restricted keys (rk_) often can't verify legacy HMAC; fulfill uses API verify instead.
  if (!authentic && webhookSecrets.length) {
    return new Response("Unauthorized", { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string; metadata?: { order_id?: string } } };
  try {
    event = JSON.parse(raw.toString("utf8")) as typeof event;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const name = String(event.event || "").toLowerCase();
  if (name === "ping" || !name) {
    return new Response("ok", { status: 200 });
  }

  if (name === "charge.success") {
    const reference = String(event.data?.reference || "").trim();
    const orderId = String(event.data?.metadata?.order_id || "").trim();
    if (reference) {
      const result = await fulfillPaystackReference(reference, orderId || undefined);
      if (!result.ok && result.status >= 500) {
        return new Response(result.error, { status: result.status });
      }
    }
  }

  return new Response("ok", { status: 200 });
}
