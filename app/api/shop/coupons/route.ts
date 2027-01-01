import { quoteCoupon } from "@/lib/shop/coupons";
import { shopError } from "@/lib/shop/guard";
import { customerLinePrices, getOrCreateCheckout, totalsForLines } from "@/lib/shop/cart";
import { peekStorefrontShop } from "@/lib/shop/shop";

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as { code?: string };
    const checkout = await getOrCreateCheckout(shop);
    const stored = (checkout.checkout_line_items ?? []) as Array<{ quantity: number; price: number; variant_id?: string | null }>;
    const lines = await customerLinePrices(stored);
    const totals = await totalsForLines(lines, shop);
    const quote = await quoteCoupon(shop.id, String(body.code || ""), totals);
    if (!quote.ok) return Response.json({ error: quote.error }, { status: 400 });
    return Response.json({
      coupon: {
        code: quote.coupon.code,
        amount: quote.coupon.amount,
        label: quote.coupon.label,
      },
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
