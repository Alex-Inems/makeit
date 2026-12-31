import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { applyPayoutSchedule, loadShopConnect, shopPayoutMode } from "@/lib/shop/bachs-accounts";
import { BachsApiError, bachsRequest, persistIdempotencyKey } from "@/lib/shop/bachs";
import { bachsAmountToKobo, koboToBachsAmount } from "@/lib/shop/bachs-money";
import { BANK_PAYOUT_FEE_KOBO } from "@/lib/shop/payment-breakdown";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Balances = {
  balances?: Array<{ currency?: string; available_balance?: string }>;
};

type Destinations = {
  destinations?: Array<{ id?: string; currency?: string; is_usable?: boolean; is_default?: boolean }>;
};

async function availableKobo(accountId: string) {
  const body = await bachsRequest<Balances>({ method: "GET", path: "/v1/balances", accountId });
  const row = (body.balances || []).find((item) => String(item.currency || "").toUpperCase() === "NGN");
  return bachsAmountToKobo(row?.available_balance);
}

async function payoutDestination(accountId: string) {
  const body = await bachsRequest<Destinations>({ method: "GET", path: "/v1/payouts/destinations", accountId });
  const rows = body.destinations || [];
  const usable = rows.filter((row) => row.is_usable && String(row.currency || "").toUpperCase() === "NGN" && row.id);
  return usable.find((row) => row.is_default) || usable[0] || null;
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const connect = await loadShopConnect(shop.id);
    const mode = await shopPayoutMode(shop.id);
    if (connect.accountId && connect.destinationStatus === "approved") {
      await applyPayoutSchedule(shop.id, connect.accountId, mode);
    }
    let available = 0;
    if (connect.accountId) {
      try {
        available = await availableKobo(connect.accountId);
      } catch {
        available = 0;
      }
    }
    return Response.json({
      mode,
      available,
      bank_approved: connect.destinationStatus === "approved",
      account_ready: Boolean(connect.accountId),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json().catch(() => ({}))) as { action?: string; mode?: string };
    const connect = await loadShopConnect(shop.id);
    if (!connect.accountId || connect.destinationStatus !== "approved") {
      return Response.json({ error: "Add a payout bank before paying out." }, { status: 400 });
    }

    if (body.action === "mode") {
      const mode = body.mode === "daily" ? "daily" : "manual";
      const db = supabaseAdmin();
      const { data } = await db.from("shop_settings").select("payments").eq("shop_id", shop.id).maybeSingle();
      const payments = data?.payments && typeof data.payments === "object" ? { ...(data.payments as Record<string, unknown>) } : {};
      payments.bachs_auto_payout = mode === "daily";
      const { error } = await db.from("shop_settings").update({ payments, updated_at: new Date().toISOString() }).eq("shop_id", shop.id);
      if (error) return shopError(error);
      await applyPayoutSchedule(shop.id, connect.accountId, mode);
      return Response.json({ mode });
    }

    const available = await availableKobo(connect.accountId);
    const receive = available - BANK_PAYOUT_FEE_KOBO;
    if (receive <= 0) {
      return Response.json({ error: "Nothing is ready to pay out yet." }, { status: 400 });
    }
    const destination = await payoutDestination(connect.accountId);
    if (!destination?.id) {
      return Response.json({ error: "Add a payout bank before paying out." }, { status: 400 });
    }
    const bucket = new Date().toISOString().slice(0, 16);
    const idempotencyKey = await persistIdempotencyKey("payout", `${shop.id}:${bucket}`, `payout-${shop.id}-${bucket}`);
    const created = await bachsRequest<{ id?: string; status?: string; amount?: string }>({
      method: "POST",
      path: "/v1/payouts",
      accountId: connect.accountId,
      idempotencyKey,
      body: {
        destination: destination.id,
        amount: koboToBachsAmount(receive),
        reference: `wallet-${shop.id}-${bucket}`,
        narration: "Yangaa wallet payout",
      },
    });
    return Response.json({
      ok: true,
      amount: receive,
      fee: BANK_PAYOUT_FEE_KOBO,
      status: created.status || "pending",
    });
  } catch (error) {
    if (error instanceof BachsApiError) return Response.json({ error: error.message }, { status: error.statusCode || 502 });
    return shopError(error as { message?: string });
  }
}
