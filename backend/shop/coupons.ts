import { supabaseAdmin } from "@/lib/supabase/admin";

type DiscountRow = {
  shop_id: string;
  title: string | null;
  value_type: string;
  value: number | string;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
};

export type CouponQuote = {
  codeId: string;
  code: string;
  amount: number;
  usage: number;
  label: string;
};

export async function quoteCoupon(
  shopId: string,
  rawCode: string,
  totals: { subtotal: number; shipping: number },
): Promise<{ ok: true; coupon: CouponQuote } | { ok: false; error: string }> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a coupon code." };

  const db = supabaseAdmin();
  const { data, error } = await db
    .from("discount_codes")
    .select("id, code, usage_count, discounts!inner(shop_id, title, value_type, value, starts_at, ends_at, usage_limit)")
    .eq("code", code)
    .eq("discounts.shop_id", shopId)
    .limit(1);
  if (error) return { ok: false, error: "Could not check that coupon." };
  const row = data?.[0] as
    | { id: string; code: string; usage_count: number | null; discounts: DiscountRow | DiscountRow[] }
    | undefined;
  if (!row) return { ok: false, error: "That coupon is not valid." };

  const discount = Array.isArray(row.discounts) ? row.discounts[0] : row.discounts;
  if (!discount || discount.shop_id !== shopId) return { ok: false, error: "That coupon is not valid." };

  const now = Date.now();
  if (discount.starts_at && Date.parse(discount.starts_at) > now) return { ok: false, error: "That coupon is not active yet." };
  if (discount.ends_at && Date.parse(discount.ends_at) < now) return { ok: false, error: "That coupon has expired." };
  const usage = Number(row.usage_count ?? 0);
  if (discount.usage_limit != null && usage >= Number(discount.usage_limit)) {
    return { ok: false, error: "That coupon has been used up." };
  }

  const amount = couponAmount(discount, totals);
  if (amount < 1 && discount.value_type !== "free_shipping") {
    return { ok: false, error: "That coupon does not apply to this order." };
  }

  return {
    ok: true,
    coupon: {
      codeId: row.id,
      code: row.code,
      amount,
      usage,
      label: couponLabel(discount, row.code),
    },
  };
}

function couponAmount(discount: DiscountRow, totals: { subtotal: number; shipping: number }) {
  if (discount.value_type === "percentage") {
    const percent = Math.min(100, Math.max(0, Number(discount.value) || 0));
    return Math.min(totals.subtotal, Math.round((totals.subtotal * percent) / 100));
  }
  if (discount.value_type === "fixed_amount") {
    const kobo = Math.round((Number(discount.value) || 0) * 100);
    return Math.min(totals.subtotal, Math.max(0, kobo));
  }
  if (discount.value_type === "free_shipping") return Math.max(0, totals.shipping);
  return 0;
}

function couponLabel(discount: DiscountRow, code: string) {
  if (discount.value_type === "percentage") return `${code} · ${Number(discount.value)}% off`;
  if (discount.value_type === "fixed_amount") return `${code} · ₦${Number(discount.value).toLocaleString("en-NG")} off`;
  if (discount.value_type === "free_shipping") return `${code} · free shipping`;
  return code;
}
