import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError } from "@/lib/shop/guard";
import { peekStorefrontShop } from "@/lib/shop/shop";

const EMAIL_COOKIE = "makeit_customer_email";

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const email = (await cookies()).get(EMAIL_COOKIE)?.value;
    if (!email) return Response.json({ customer: null, orders: [] });
    const { data: customer } = await supabaseAdmin()
      .from("customers")
      .select("id, email, first_name, last_name, orders_count, total_spent")
      .eq("shop_id", shop.id)
      .eq("email", email)
      .maybeSingle();
    if (!customer) return Response.json({ customer: null, orders: [] });
    const { data: orders } = await supabaseAdmin()
      .from("orders")
      .select("id, name, total_price, financial_status, fulfillment_status, created_at")
      .eq("shop_id", shop.id)
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });
    return Response.json({ customer, orders: orders ?? [] });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const { data: customer } = await supabaseAdmin()
      .from("customers")
      .select("id, email, first_name, last_name")
      .eq("shop_id", shop.id)
      .eq("email", email)
      .maybeSingle();
    if (!customer) return Response.json({ error: "No customer with that email" }, { status: 404 });
    const res = NextResponse.json({ customer });
    res.cookies.set(EMAIL_COOKIE, email, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
    return res;
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
