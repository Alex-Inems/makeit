import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError } from "@/lib/shop/guard";
import { accessOnlyCart, addToCart, cartCookieName, CART_COOKIE, customerLinePrices, enrichCartLines, getCartToken, getOrCreateCheckout, totalsForLines } from "@/lib/shop/cart";
import { peekStorefrontShop } from "@/lib/shop/shop";

const empty = { token: null, lines: [], subtotal: 0, shipping: 0, tax: 0, total: 0 };

function cartLines(value: unknown) {
  const rows = Array.isArray(value) ? value : [];
  return rows.map((row) => {
    const line = row as { id?: string; title?: string; quantity?: number; price?: number; variant_id?: string | null };
    return {
      id: String(line.id || ""),
      title: String(line.title || ""),
      quantity: Number(line.quantity || 0),
      price: Number(line.price || 0),
      variant_id: line.variant_id ?? null,
    };
  });
}

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json(empty);
    const token = await getCartToken(shop.id);
    if (!token) return Response.json(empty);
    const { data } = await supabaseAdmin()
      .from("checkouts")
      .select("*, checkout_line_items(*)")
      .eq("token", token)
      .eq("shop_id", shop.id)
      .eq("status", "open")
      .maybeSingle();
    if (!data) return Response.json(empty);
    const stored = cartLines(data.checkout_line_items);
    const priced = await customerLinePrices(stored);
    const lines = await enrichCartLines(priced);
    const single = await accessOnlyCart(shop.id, new URL(request.url).searchParams.get("preview_template"));
    const totals = await totalsForLines(priced, shop, single ? { digitalOnly: true } : undefined);
    return Response.json({ token: data.token, checkout_id: data.id, lines, ...totals });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = await request.json();
    const single = await accessOnlyCart(shop.id, new URL(request.url).searchParams.get("preview_template"));
    const result = await addToCart(String(body.variant_id), Number(body.quantity || 1), shop, single);
    const res = NextResponse.json(result);
    res.cookies.set(cartCookieName(shop.id), result.token, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 14 });
    return res;
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = await request.json();
    const db = supabaseAdmin();
    if (body.remove_id) {
      await db.from("checkout_line_items").delete().eq("id", body.remove_id);
    } else if (body.line_id) {
      await db.from("checkout_line_items").update({ quantity: Number(body.quantity) }).eq("id", body.line_id);
    }
    const checkout = await getOrCreateCheckout(shop);
    const { data: lines } = await db.from("checkout_line_items").select("*").eq("checkout_id", checkout.id);
    const priced = await customerLinePrices(cartLines(lines));
    const single = await accessOnlyCart(shop.id, new URL(request.url).searchParams.get("preview_template"));
    const totals = await totalsForLines(priced, shop, single ? { digitalOnly: true } : undefined);
    await db
      .from("checkouts")
      .update({ subtotal_price: totals.subtotal, total_tax: totals.tax, total_price: totals.total })
      .eq("id", checkout.id);
    return Response.json({ token: checkout.token, lines: await enrichCartLines(priced), ...totals });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function DELETE(request: Request) {
  const shop = await peekStorefrontShop(request);
  const jar = await cookies();
  if (shop) jar.delete(cartCookieName(shop.id));
  jar.delete(CART_COOKIE);
  return Response.json({ ok: true });
}
