import { cookies } from "next/headers";
import { shopError } from "@/lib/shop/guard";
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

    const db = supabaseAdmin();
    const { data: order } = await db
      .from("orders")
      .select("id, email, total_price")
      .eq("id", orderId)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (!order) return Response.json({ error: "Not found" }, { status: 404 });
    const email = (await cookies()).get("makeit_customer_email")?.value;
    if (!email || String(order.email || "").toLowerCase() !== email.toLowerCase()) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    await db
      .from("orders")
      .update({
        financial_status: "paid",
        total_outstanding: 0,
        note: reference ? `Payment: paystack ${reference}` : "Payment: paystack",
      })
      .eq("id", orderId);
    await db
      .from("transactions")
      .update({ status: "success", gateway: "paystack" })
      .eq("order_id", orderId);
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
