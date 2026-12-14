import { fulfillPaystackReference } from "@/lib/shop/paystack-fulfill";
import { publicAppOrigin } from "@/lib/shop/paystack";

/** Complete a Paystack redirect callback (reference query / JSON body). */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    reference?: string;
    order_id?: string;
  };
  const reference = String(body.reference || "").trim();
  if (!reference) {
    return Response.json({ error: "Payment reference is required" }, { status: 400 });
  }
  const result = await fulfillPaystackReference(reference, body.order_id);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  const domain = result.shop_domain;
  const origin = domain
    ? domain.includes("://")
      ? domain.replace(/\/$/, "")
      : `https://${domain}`
    : publicAppOrigin();
  return Response.json({
    ok: true,
    already_paid: result.already_paid || false,
    order_id: result.order_id,
    redirect: `${origin}/checkout/confirmation?order=${result.order_id}`,
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = String(url.searchParams.get("reference") || url.searchParams.get("trxref") || "").trim();
  if (!reference) {
    return Response.redirect(new URL("/payment-success?error=missing_reference", publicAppOrigin()));
  }
  const result = await fulfillPaystackReference(reference);
  if (!result.ok) {
    return Response.redirect(
      new URL(`/payment-success?error=${encodeURIComponent(result.error)}`, publicAppOrigin()),
    );
  }
  const domain = result.shop_domain;
  const origin = domain
    ? domain.includes("://")
      ? domain.replace(/\/$/, "")
      : `https://${domain}`
    : publicAppOrigin();
  return Response.redirect(`${origin}/checkout/confirmation?order=${result.order_id}`);
}
