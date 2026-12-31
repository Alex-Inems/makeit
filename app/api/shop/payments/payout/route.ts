import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { applyPayoutSchedule, loadShopConnect, shopPayoutMode } from "@/lib/shop/bachs-accounts";
import { BachsApiError, bachsRequest, persistIdempotencyKey } from "@/lib/shop/bachs";
import { bachsAmountToKobo, koboToBachsAmount } from "@/lib/shop/bachs-money";
import { BANK_PAYOUT_FEE_KOBO } from "@/lib/shop/payment-breakdown";
import { supabaseAdmin } from "@/lib/supabase/admin";

type BalanceRow = {
  currency?: string;
  available_balance?: string;
  pending_balance?: string;
  reserve_balance?: string;
};

type Balances = {
  balances?: BalanceRow[];
  pending_settlements_by_day?: Array<Record<string, unknown>>;
  pending_settlements_undated?: Array<Record<string, unknown>>;
};

type Destination = {
  id?: string;
  currency?: string;
  is_usable?: boolean;
  is_default?: boolean;
  status?: string;
  bank_name?: string;
  account_name?: string;
  account_number?: string;
};

type Destinations = { destinations?: Destination[] };

type PayoutItem = {
  id?: string;
  status?: string;
  amount?: string;
  fee?: string;
  total_debited?: string;
  currency?: string;
  created_at?: string;
  completed_at?: string;
  failure_reason?: string | null;
};

type TransferItem = {
  id?: string;
  source?: string;
  destination?: string;
  amount?: string;
  currency?: string;
  status?: string;
  kind?: string;
  description?: string;
  created_at?: string;
};

function ngnRow(body: Balances) {
  return (body.balances || []).find((item) => String(item.currency || "").toUpperCase() === "NGN");
}

function last4(value: unknown) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 4 ? digits.slice(-4) : "";
}

function publicBank(row: Destination) {
  return {
    bank_name: String(row.bank_name || "Bank"),
    account_name: String(row.account_name || ""),
    last4: last4(row.account_number),
    status: String(row.status || ""),
    is_default: Boolean(row.is_default),
  };
}

function upcomingFrom(rows: Array<Record<string, unknown>> | undefined, undated: boolean) {
  return (rows || []).map((row) => ({
    date: undated ? "" : String(row.date || row.available_on || row.day || row.settlement_date || ""),
    amount: bachsAmountToKobo(String(row.amount || row.pending_balance || row.total || "0")),
  })).filter((row) => row.amount > 0);
}

async function availableKobo(accountId: string) {
  const body = await bachsRequest<Balances>({ method: "GET", path: "/v1/balances", accountId });
  return bachsAmountToKobo(ngnRow(body)?.available_balance);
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
    const accountId = connect.accountId;
    const [balanceBody, destinationBody, payoutBody, transferBody] = await Promise.all([
      accountId ? bachsRequest<Balances>({ method: "GET", path: "/v1/balances", accountId }).catch(() => null) : null,
      accountId ? bachsRequest<Destinations>({ method: "GET", path: "/v1/payouts/destinations", accountId }).catch(() => null) : null,
      accountId ? bachsRequest<{ items?: PayoutItem[] }>({ method: "GET", path: "/v1/payouts?limit=50", accountId }).catch(() => null) : null,
      accountId
        ? bachsRequest<{ items?: TransferItem[] }>({
            method: "GET",
            path: `/v1/transfers?limit=50&connected_account_id=${encodeURIComponent(accountId)}`,
            accountId,
          }).catch(() => null)
        : null,
    ]);
    const ngn = balanceBody ? ngnRow(balanceBody) : undefined;
    const banks = (destinationBody?.destinations || [])
      .filter((row) => String(row.currency || "").toUpperCase() === "NGN")
      .map(publicBank);
    const withdrawals = (payoutBody?.items || [])
      .filter((row) => String(row.currency || "NGN").toUpperCase() === "NGN")
      .map((row) => ({
        id: String(row.id || ""),
        status: String(row.status || ""),
        amount: bachsAmountToKobo(row.amount),
        fee: bachsAmountToKobo(row.fee),
        debited: bachsAmountToKobo(row.total_debited),
        created_at: row.created_at || "",
        completed_at: row.completed_at || "",
        failure_reason: row.failure_reason ? String(row.failure_reason) : "",
      }));
    const sales = (transferBody?.items || [])
      .filter((row) => row.destination === accountId && String(row.currency || "").toUpperCase() === "NGN")
      .map((row) => ({
        id: String(row.id || ""),
        kind: "sale" as const,
        title: "Sale added to wallet",
        detail: row.description || "Customer payment",
        amount: bachsAmountToKobo(row.amount),
        status: String(row.status || ""),
        created_at: row.created_at || "",
      }));
    const activity = [
      ...sales,
      ...withdrawals.map((row) => ({
        id: row.id,
        kind: "withdrawal" as const,
        title: "Withdrawal to bank",
        detail: row.failure_reason || row.status,
        amount: row.debited || row.amount,
        status: row.status,
        created_at: row.created_at,
      })),
    ].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const upcoming = [
      ...upcomingFrom(balanceBody?.pending_settlements_by_day, false),
      ...upcomingFrom(balanceBody?.pending_settlements_undated, true),
    ];
    return Response.json({
      mode,
      available: bachsAmountToKobo(ngn?.available_balance),
      pending: bachsAmountToKobo(ngn?.pending_balance),
      reserve: bachsAmountToKobo(ngn?.reserve_balance),
      upcoming,
      banks,
      withdrawals,
      activity,
      bank_approved: banks.some((bank) => bank.status === "approved" && bank.is_default) || connect.destinationStatus === "approved",
      account_ready: Boolean(accountId),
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
    const bucket = new Date().toISOString().slice(0, 16).replace(/[^0-9]/g, "");
    const shopKey = shop.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
    const reference = `wallet_${shopKey}_${bucket}`.slice(0, 128);
    const idempotencyKey = await persistIdempotencyKey("payout", `${shop.id}:${bucket}`, `payout-${shop.id}-${bucket}`);
    const created = await bachsRequest<{ id?: string; status?: string; amount?: string }>({
      method: "POST",
      path: "/v1/payouts",
      accountId: connect.accountId,
      idempotencyKey,
      body: {
        destination: destination.id,
        amount: koboToBachsAmount(receive),
        reference,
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
