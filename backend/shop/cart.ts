import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getStorefrontShop, type Shop } from "./shop";
import { nextOrderNumber } from "./catalog";
import { pricedForCustomer } from "@/lib/shop/price-fees";
import { quoteCoupon } from "@/lib/shop/coupons";

export function cartCookieName(shopId: string) {
  return `makeit_cart_${shopId}`;
}

export const CART_COOKIE = "makeit_cart";

export async function getCartToken(shopId: string) {
  const jar = await cookies();
  return jar.get(cartCookieName(shopId))?.value ?? jar.get(CART_COOKIE)?.value ?? null;
}

export async function getOrCreateCheckout(shop?: Shop) {
  const current = shop ?? (await getStorefrontShop());
  const db = supabaseAdmin();
  const token = await getCartToken(current.id);
  if (token) {
    const { data } = await db
      .from("checkouts")
      .select("*, checkout_line_items(*)")
      .eq("token", token)
      .eq("shop_id", current.id)
      .eq("status", "open")
      .maybeSingle();
    if (data) return data;
  }
  const created = crypto.randomUUID().replace(/-/g, "");
  const { data, error } = await db
    .from("checkouts")
    .insert({
      shop_id: current.id,
      token: created,
      abandoned_checkout_url: `/checkouts/${created}`,
    })
    .select("*, checkout_line_items(*)")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function totalsForLines(
  lines: Array<{ quantity: number; price: number; variant_id?: string | null }>,
  shop?: Shop,
  opts?: { digitalOnly?: boolean },
) {
  const current = shop ?? (await getStorefrontShop());
  const db = supabaseAdmin();
  const priced = await customerLinePrices(lines);
  const subtotal = priced.reduce((sum, line) => sum + line.price * line.quantity, 0);
  // Only this shop's rates — never pick another store's ₦2,500 demo shipping.
  const { data: rate } = await db
    .from("shipping_rates")
    .select("price, shipping_zones!inner(shop_id)")
    .eq("shipping_zones.shop_id", current.id)
    .order("price", { ascending: true })
    .limit(1)
    .maybeSingle();
  const { data: tax } = await db.from("tax_rates").select("rate").eq("shop_id", current.id).limit(1).maybeSingle();
  let digitalOnly = opts?.digitalOnly;
  if (digitalOnly === undefined) {
    const variantIds = lines.map((line) => line.variant_id).filter(Boolean) as string[];
    if (variantIds.length) {
      const { cartHasOnlyDigital } = await import("./digital");
      digitalOnly = await cartHasOnlyDigital(variantIds);
    } else {
      digitalOnly = false;
    }
  }
  const shipping = lines.length && !digitalOnly ? Number(rate?.price ?? 0) : 0;
  const taxAmount = current.taxes_included ? 0 : Math.round(subtotal * Number(tax?.rate ?? 0));
  return { subtotal, shipping, tax: taxAmount, total: subtotal + shipping + taxAmount, digitalOnly: Boolean(digitalOnly) };
}

export async function customerLinePrices<T extends { price: number; variant_id?: string | null }>(lines: T[]) {
  const ids = [...new Set(lines.map((line) => line.variant_id).filter(Boolean))] as string[];
  if (!ids.length) return lines;
  const db = supabaseAdmin();
  const { data } = await db.from("product_variants").select("id, price").in("id", ids);
  const merchant = new Map((data ?? []).map((row) => [String(row.id), Number(row.price) || 0]));
  return lines.map((line) => {
    if (!line.variant_id || !merchant.has(line.variant_id)) return line;
    return { ...line, price: pricedForCustomer(merchant.get(line.variant_id) || 0).customer };
  });
}

export async function accessOnlyCart(shopId: string, preview?: string | null) {
  if (preview === "orisis") return true;
  const { data } = await supabaseAdmin().from("shop_settings").select("brand").eq("shop_id", shopId).maybeSingle();
  const look = (data?.brand as { store_look?: string } | null)?.store_look;
  return look === "orisis";
}

export async function addToCart(variantId: string, quantity: number, shop?: Shop, single = false) {
  const db = supabaseAdmin();
  const current = shop ?? (await getStorefrontShop());
  const checkout = await getOrCreateCheckout(current);
  const { data: variant, error: variantError } = await db
    .from("product_variants")
    .select("id, price, title, product_id, products(title, status, product_media(src))")
    .eq("id", variantId)
    .maybeSingle();
  if (variantError || !variant) throw new Error(variantError?.message || "Variant not found");
  const product = (Array.isArray(variant.products) ? variant.products[0] : variant.products) as
    | { title?: string; status?: string; product_media?: Array<{ src?: string | null }> }
    | null;
  if (product?.status !== "active" || !product.product_media?.some((item) => item.src)) {
    throw new Error("This item is not for sale yet.");
  }
  const title = product?.title || variant.title;
  const existing = (checkout.checkout_line_items as Array<{ id: string; variant_id: string; quantity: number }>).find(
    (line) => line.variant_id === variantId,
  );
  const nextQuantity = single ? 1 : existing ? existing.quantity + quantity : quantity;
  if (existing) {
    await db
      .from("checkout_line_items")
      .update({ quantity: nextQuantity })
      .eq("id", existing.id);
  } else {
    await db.from("checkout_line_items").insert({
      checkout_id: checkout.id,
      variant_id: variantId,
      title,
      quantity: single ? 1 : quantity,
      price: pricedForCustomer(Number(variant.price) || 0).customer,
    });
  }
  const { data: lines } = await db.from("checkout_line_items").select("*").eq("checkout_id", checkout.id);
  const totals = await totalsForLines(lines ?? [], current, single ? { digitalOnly: true } : undefined);
  await db
    .from("checkouts")
    .update({
      subtotal_price: totals.subtotal,
      total_tax: totals.tax,
      total_price: totals.total,
      updated_at: new Date().toISOString(),
    })
    .eq("id", checkout.id);
  return { token: checkout.token, ...totals, lines: lines ?? [] };
}

export async function enrichCartLines(
  lines: Array<{ id: string; title: string; quantity: number; price: number; variant_id?: string | null }>,
) {
  const ids = [...new Set(lines.map((line) => line.variant_id).filter(Boolean))] as string[];
  if (!ids.length) {
    return lines.map((line) => ({
      ...line,
      image: null,
      image_alt: line.title,
      stock: null as number | null,
      variant_title: null as string | null,
      compare_at_price: null as number | null,
    }));
  }
  const db = supabaseAdmin();
  const { data } = await db
    .from("product_variants")
    .select("id, title, option1, option2, option3, compare_at_price, image_id, inventory_items(inventory_levels(available)), products(title, product_type, is_digital, tags, product_media(id, src, alt, position))")
    .in("id", ids);
  const byId = new Map((data ?? []).map((row) => [row.id, row]));
  return lines.map((line) => {
    const variant = (line.variant_id ? byId.get(line.variant_id) : null) as
      | {
          title?: string | null;
          option1?: string | null;
          option2?: string | null;
          option3?: string | null;
          compare_at_price?: number | null;
          image_id?: string | null;
          inventory_items?: unknown;
          products?: unknown;
        }
      | null
      | undefined;
    const product = variant?.products as { title?: string; product_type?: string | null; is_digital?: boolean | null; tags?: string[] | null; product_media?: Array<{ id?: string; src?: string | null; alt?: string | null; position?: number }> } | Array<{ title?: string; product_type?: string | null; is_digital?: boolean | null; tags?: string[] | null; product_media?: Array<{ id?: string; src?: string | null; alt?: string | null; position?: number }> }> | null;
    const prod = Array.isArray(product) ? product[0] : product;
    const media = (prod?.product_media ?? []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const match = variant?.image_id ? media.find((item) => item.id === variant.image_id) : media[0];
    const items = variant?.inventory_items;
    const itemList = !items ? [] : Array.isArray(items) ? items : [items];
    const levels = itemList.flatMap((item) => {
      const raw = (item as { inventory_levels?: unknown }).inventory_levels;
      return !raw ? [] : Array.isArray(raw) ? raw : [raw];
    }) as Array<{ available?: number | null }>;
    const stock = levels.length ? levels.reduce((sum, level) => sum + Number(level.available ?? 0), 0) : null;
    const optionLabel = [variant?.option1, variant?.option2, variant?.option3].filter(Boolean).join(" • ");
    const variantTitle = optionLabel || (variant?.title && variant.title !== "Default Title" ? variant.title : null);
    return {
      ...line,
      image: match?.src || null,
      image_alt: match?.alt || prod?.title || line.title,
      stock,
      variant_title: variantTitle,
      compare_at_price: variant?.compare_at_price ?? null,
      product_type: prod?.product_type ?? null,
      is_digital: Boolean(prod?.is_digital),
      tags: prod?.tags ?? [],
    };
  });
}

export async function completeCheckout(input: {
  email: string;
  phone?: string;
  shipping_address: Record<string, string>;
  shop?: Shop;
  payment_method?: string;
  note?: string;
  coupon?: string;
}) {
  const shop = input.shop ?? (await getStorefrontShop());
  const db = supabaseAdmin();
  const checkout = await getOrCreateCheckout(shop);
  const stored = (checkout.checkout_line_items ?? []) as Array<{
    variant_id: string | null;
    title: string;
    quantity: number;
    price: number;
  }>;
  if (!stored.length) throw new Error("Cart is empty");
  const lines = await customerLinePrices(stored);
  const totals = await totalsForLines(lines, shop);
  let couponOff = 0;
  let couponCodeId = "";
  let couponUsage = 0;
  if (input.coupon?.trim()) {
    const quote = await quoteCoupon(shop.id, input.coupon, totals);
    if (!quote.ok) throw new Error(quote.error);
    couponOff = quote.coupon.amount;
    couponCodeId = quote.coupon.codeId;
    couponUsage = quote.coupon.usage;
  }
  const payable = Math.max(0, totals.total - couponOff);
  const orderNumber = await nextOrderNumber(shop.id);

  let customerId: string | null = null;
  const { data: existingCustomer } = await db
    .from("customers")
    .select("id, orders_count, total_spent")
    .eq("shop_id", shop.id)
    .eq("email", input.email)
    .maybeSingle();
  if (existingCustomer) {
    customerId = existingCustomer.id;
    await db
      .from("customers")
      .update({
        orders_count: (existingCustomer.orders_count ?? 0) + 1,
        total_spent: (existingCustomer.total_spent ?? 0) + payable,
      })
      .eq("id", existingCustomer.id);
  } else {
    const { data: created } = await db
      .from("customers")
      .insert({
        shop_id: shop.id,
        email: input.email,
        first_name: input.shipping_address.first_name,
        last_name: input.shipping_address.last_name,
        phone: input.phone ?? null,
        orders_count: 1,
        total_spent: payable,
      })
      .select("id")
      .single();
    customerId = created?.id ?? null;
  }

  const { data: order, error: orderError } = await db
    .from("orders")
    .insert({
      shop_id: shop.id,
      order_number: orderNumber,
      name: `#${orderNumber}`,
      email: input.email,
      phone: input.phone ?? null,
      customer_id: customerId,
      financial_status: "pending",
      fulfillment_status: "unfulfilled",
      status: "open",
      subtotal_price: totals.subtotal,
      total_discounts: couponOff,
      total_shipping: totals.shipping,
      total_tax: totals.tax,
      total_price: payable,
      total_outstanding: payable,
      processed_at: new Date().toISOString(),
      shipping_address: input.shipping_address,
      billing_address: input.shipping_address,
      source_name: "web",
      note: [input.note, input.payment_method ? `Payment: ${input.payment_method}` : "", input.coupon?.trim() ? `Coupon: ${input.coupon.trim().toUpperCase()}` : ""].filter(Boolean).join(" · ") || null,
    })
    .select("*")
    .single();
  if (orderError) throw new Error(orderError.message);
  if (couponCodeId) {
    await db.from("discount_codes").update({ usage_count: couponUsage + 1 }).eq("id", couponCodeId);
  }

  for (const line of lines) {
    let productId: string | null = null;
    if (line.variant_id) {
      const { data: variant } = await db.from("product_variants").select("product_id").eq("id", line.variant_id).maybeSingle();
      productId = variant?.product_id ?? null;
    }
    await db.from("order_line_items").insert({
      order_id: order.id,
      variant_id: line.variant_id,
      product_id: productId,
      title: line.title,
      quantity: line.quantity,
      price: line.price,
    });
    if (line.variant_id) {
      const { data: item } = await db.from("inventory_items").select("id").eq("variant_id", line.variant_id).maybeSingle();
      if (item) {
        const { data: level } = await db
          .from("inventory_levels")
          .select("id, available")
          .eq("inventory_item_id", item.id)
          .limit(1)
          .maybeSingle();
        if (level) {
          await db
            .from("inventory_levels")
            .update({ available: Math.max(0, (level.available ?? 0) - line.quantity) })
            .eq("id", level.id);
        }
      }
    }
  }

  await db.from("transactions").insert({
    order_id: order.id,
    kind: "sale",
    status: "pending",
    amount: payable,
    gateway: input.payment_method || "manual",
  });
  await db
    .from("checkouts")
    .update({
      status: "completed",
      email: input.email,
      phone: input.phone ?? null,
      customer_id: customerId,
      shipping_address: input.shipping_address,
      completed_at: new Date().toISOString(),
    })
    .eq("id", checkout.id);

  try {
    const { notifyOrderPlaced } = await import("./notify");
    await notifyOrderPlaced(
      shop,
      {
        id: order.id,
        name: order.name,
        email: input.email,
        phone: input.phone ?? null,
        total_price: order.total_price,
      },
      { digitalOnly: Boolean(totals.digitalOnly) },
    );
  } catch (error) {
    console.error("[notify] order", error);
  }

  return order;
}
