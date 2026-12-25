import "server-only";
import { platformFeePercent } from "@/lib/shop/platform-fee";
import { isMissingRelation } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Hold window framed as payment-issue protection (aligns with typical T+1 settlement). */
export const BALANCE_HOLD_MS = 24 * 60 * 60 * 1000;

export type BalanceEntry = {
  id: string;
  order_id: string | null;
  paystack_reference: string | null;
  amount_gross: number;
  amount_fee: number;
  amount_net: number;
  status: "pending" | "available" | "reversed";
  available_at: string;
  note: string | null;
  created_at: string;
  bachs_transfer_id?: string | null;
  bachs_charge_id?: string | null;
  payout_status?: string | null;
};

export type BalanceSummary = {
  pending: number;
  available: number;
  pending_until: string | null;
  hold_hours: number;
  entries: BalanceEntry[];
  unavailable?: boolean;
};

function feeForGross(grossKobo: number) {
  const pct = platformFeePercent();
  return Math.max(0, Math.round((grossKobo * pct) / 100));
}

export async function releaseDueBalanceEntries(shopId: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("shop_balance_entries")
    .update({ status: "available", updated_at: new Date().toISOString() })
    .eq("shop_id", shopId)
    .eq("status", "pending")
    .lte("available_at", new Date().toISOString());
  if (error && !isMissingRelation(error) && !String(error.message || "").toLowerCase().includes("shop_balance")) {
    throw new Error(error.message);
  }
}

/**
 * Credit merchant net after a verified Paystack sale.
 * Idempotent per shop + order.
 */
export async function creditShopBalanceFromOrder(input: {
  shopId: string;
  orderId: string;
  grossKobo: number;
  paystackReference?: string | null;
}) {
  const gross = Math.max(0, Math.round(Number(input.grossKobo) || 0));
  if (!gross) return null;
  const fee = feeForGross(gross);
  const net = Math.max(0, gross - fee);
  const availableAt = new Date(Date.now() + BALANCE_HOLD_MS).toISOString();
  const db = supabaseAdmin();

  const { data: existing } = await db
    .from("shop_balance_entries")
    .select("id, status")
    .eq("shop_id", input.shopId)
    .eq("order_id", input.orderId)
    .maybeSingle();

  if (existing?.id) return existing;

  const { data, error } = await db
    .from("shop_balance_entries")
    .insert({
      shop_id: input.shopId,
      order_id: input.orderId,
      paystack_reference: input.paystackReference || null,
      amount_gross: gross,
      amount_fee: fee,
      amount_net: net,
      status: "pending",
      available_at: availableAt,
      note: "Pending for 24 hours in case of payment issues",
    })
    .select("id, status")
    .single();

  if (error) {
    if (isMissingRelation(error) || /shop_balance|schema cache|does not exist/i.test(error.message || "")) {
      console.warn("[balance] table missing — run migration 0014_shop_balance.sql");
      return null;
    }
    // Unique race: another request already inserted.
    if (/duplicate|unique/i.test(error.message || "")) {
      return { id: "existing", status: "pending" };
    }
    throw new Error(error.message);
  }
  return data;
}

export async function creditShopBalanceFromBachsTransfer(input: {
  chargeId: string;
  transferId: string;
  destinationAccountId: string;
  amount: string;
}) {
  const chargeId = String(input.chargeId || "").trim();
  const accountId = String(input.destinationAccountId || "").trim();
  if (!chargeId || !accountId) return null;

  const db = supabaseAdmin();
  const { data: shop } = await db.from("shops").select("id").eq("bachs_account_id", accountId).maybeSingle();
  if (!shop?.id) return null;

  const { data: order } = await db
    .from("orders")
    .select("id, total_price, bachs_destination_amount")
    .eq("shop_id", shop.id)
    .eq("bachs_charge_id", chargeId)
    .maybeSingle();
  if (!order?.id) return null;

  const { bachsAmountToKobo } = await import("@/lib/shop/bachs-money");
  const { platformFeePercent } = await import("@/lib/shop/platform-fee");
  const gross = Math.max(0, Math.round(Number(order.total_price) || 0));
  const net = bachsAmountToKobo(input.amount) || Math.max(0, Number(order.bachs_destination_amount) || 0);
  const fee = Math.max(0, gross - net);
  void platformFeePercent;

  const { data: existing } = await db
    .from("shop_balance_entries")
    .select("id, status")
    .eq("shop_id", shop.id)
    .eq("order_id", order.id)
    .maybeSingle();

  const now = new Date().toISOString();
  if (existing?.id) {
    if (existing.status === "reversed") return existing;
    await db
      .from("shop_balance_entries")
      .update({
        status: "available",
        available_at: now,
        bachs_transfer_id: input.transferId || null,
        bachs_charge_id: chargeId,
        amount_net: net,
        amount_fee: fee,
        amount_gross: gross,
        note: "Seller share transferred",
        updated_at: now,
      })
      .eq("id", existing.id);
    return existing;
  }

  const { data, error } = await db
    .from("shop_balance_entries")
    .insert({
      shop_id: shop.id,
      order_id: order.id,
      amount_gross: gross,
      amount_fee: fee,
      amount_net: net,
      status: "available",
      available_at: now,
      bachs_transfer_id: input.transferId || null,
      bachs_charge_id: chargeId,
      payout_status: "pending",
      note: "Seller share transferred",
    })
    .select("id, status")
    .single();
  if (error) {
    if (isMissingRelation(error) || /shop_balance|schema cache|does not exist/i.test(error.message || "")) {
      return null;
    }
    if (/duplicate|unique/i.test(error.message || "")) return { id: "existing", status: "available" };
    throw new Error(error.message);
  }
  return data;
}

export async function markShopPayoutStatus(input: {
  accountId: string;
  payoutId: string;
  status: "paid" | "failed";
  amount?: string;
  currency?: string;
}) {
  const accountId = String(input.accountId || "").trim();
  if (!accountId) return;
  const db = supabaseAdmin();
  const { data: shop } = await db.from("shops").select("id").eq("bachs_account_id", accountId).maybeSingle();
  if (!shop?.id) return;

  const now = new Date().toISOString();
  if (input.payoutId) {
    await db.from("bachs_payouts").upsert({
      id: input.payoutId,
      shop_id: shop.id,
      account_id: accountId,
      status: input.status,
      amount: input.amount || null,
      currency: input.currency || "NGN",
      updated_at: now,
    });
  }

  if (input.status === "paid") {
    await db
      .from("shop_balance_entries")
      .update({ payout_status: "paid", updated_at: now, note: "Paid out to bank" })
      .eq("shop_id", shop.id)
      .eq("status", "available")
      .neq("payout_status", "paid");
  } else {
    await db
      .from("shop_balance_entries")
      .update({ payout_status: "failed", updated_at: now, note: "Payout failed — money returned to balance" })
      .eq("shop_id", shop.id)
      .eq("payout_status", "pending");
  }
}

export async function getShopBalanceSummary(shopId: string): Promise<BalanceSummary> {
  const holdHours = Math.round(BALANCE_HOLD_MS / (60 * 60 * 1000));
  try {
    await releaseDueBalanceEntries(shopId);
    const db = supabaseAdmin();
    const primary = await db
      .from("shop_balance_entries")
      .select(
        "id, order_id, paystack_reference, amount_gross, amount_fee, amount_net, status, available_at, note, created_at, bachs_transfer_id, bachs_charge_id, payout_status",
      )
      .eq("shop_id", shopId)
      .neq("status", "reversed")
      .order("created_at", { ascending: false })
      .limit(40);

    let data: BalanceEntry[] | null = (primary.data ?? null) as BalanceEntry[] | null;
    let error = primary.error;
    if (error && /bachs_|payout_status|schema cache|column/i.test(error.message || "")) {
      const fallback = await db
        .from("shop_balance_entries")
        .select(
          "id, order_id, paystack_reference, amount_gross, amount_fee, amount_net, status, available_at, note, created_at",
        )
        .eq("shop_id", shopId)
        .neq("status", "reversed")
        .order("created_at", { ascending: false })
        .limit(40);
      data = (fallback.data ?? null) as BalanceEntry[] | null;
      error = fallback.error;
    }

    if (error) {
      if (isMissingRelation(error) || /shop_balance|schema cache|does not exist/i.test(error.message || "")) {
        return { pending: 0, available: 0, pending_until: null, hold_hours: holdHours, entries: [], unavailable: true };
      }
      throw new Error(error.message);
    }

    const entries = (data ?? []) as BalanceEntry[];
    let pending = 0;
    let available = 0;
    let pendingUntil: string | null = null;
    for (const row of entries) {
      if (row.status === "pending") {
        pending += Number(row.amount_net || 0);
        if (!pendingUntil || row.available_at < pendingUntil) pendingUntil = row.available_at;
      } else if (row.status === "available") {
        available += Number(row.amount_net || 0);
      }
    }

    return {
      pending,
      available,
      pending_until: pendingUntil,
      hold_hours: holdHours,
      entries,
    };
  } catch (error) {
    const message = String((error as Error)?.message || "");
    if (/shop_balance|schema cache|does not exist/i.test(message)) {
      return { pending: 0, available: 0, pending_until: null, hold_hours: holdHours, entries: [], unavailable: true };
    }
    throw error;
  }
}
