import { cookies } from "next/headers";
import { shopError } from "@/lib/shop/guard";
import { parsePayments } from "@/lib/shop/payments";
import { verifyPaystackReference } from "@/lib/shop/paystack";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json()) as { order_id?: string; reference?: string };
    const orderId = String(body.order_id || "").trim();
    const reference = String(body.reference || "").trim();
    if (!orderId) return Response.json({ error: "Order is required" }, { status: 400 });
    if (!reference) return Response.json({ error: "Payment reference is required" }, { status: 400 });

    const db = supabaseAdmin();
    const { data: order } = await db
      .from("orders")
      .select("id, email, total_price, financial_status")
      .eq("id", orderId)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (!order) return Response.json({ error: "Not found" }, { status: 404 });

    const email = (await cookies()).get("makeit_customer_email")?.value;
    if (!email || String(order.email || "").toLowerCase() !== email.toLowerCase()) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    if (String(order.financial_status || "").toLowerCase() === "paid") {
      return Response.json({ ok: true, already_paid: true });
    }

    const { data: settings } = await db.from("shop_settings").select("payments").eq("shop_id", shop.id).maybeSingle();
    const pay = parsePayments(settings?.payments);
    const secret = pay.paystack_secret_key || process.env.PAYSTACK_SECRET_KEY?.trim() || "";
    if (!secret) {
      return Response.json(
        { error: "Paystack secret key is not configured. Add it under Settings → Get paid." },
        { status: 503 },
      );
    }

    const verified = await verifyPaystackReference(secret, reference);
    if (!verified.ok) {
      return Response.json({ error: verified.error }, { status: 400 });
    }
    const expected = Number(order.total_price || 0);
    if (verified.amount !== expected) {
      return Response.json({ error: "Payment amount does not match this order." }, { status: 400 });
    }

    const { markOrderPaid } = await import("@/lib/shop/digital");
    await markOrderPaid(shop.id, orderId, `Payment: paystack ${verified.reference}`);
    await db.from("transactions").update({ gateway: "paystack" }).eq("order_id", orderId);
    try {
      const { creditShopBalanceFromOrder } = await import("@/lib/shop/balance");
      await creditShopBalanceFromOrder({
        shopId: shop.id,
        orderId,
        grossKobo: Number(order.total_price || 0),
        paystackReference: verified.reference,
      });
    } catch (error) {
      console.error("[balance] credit after checkout paid", error);
    }
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
