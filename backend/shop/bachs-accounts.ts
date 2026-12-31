import "server-only";
import { getAccount, isValidEmail } from "@/lib/auth/account";
import {
  BachsApiError,
  bachsDashboardUrls,
  bachsRequest,
  marketplaceBachsReady,
  persistIdempotencyKey,
} from "@/lib/shop/bachs";
import { bachsAmountToKobo } from "@/lib/shop/bachs-money";
import { parsePayments } from "@/lib/shop/payments";
import { isMissingRelation, type Shop } from "@/lib/shop/shop";
import { configuredAppDomain } from "@/lib/shop/url";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type ShopConnect = {
  accountId: string;
  destinationStatus: string;
  scheduleSet: boolean;
};

function splitPersonName(first?: string | null, last?: string | null, shopName?: string) {
  const firstName = String(first || "").trim();
  const lastName = String(last || "").trim();
  if (firstName && lastName) return { first_name: firstName, last_name: lastName };
  const parts = String(shopName || "Store Owner")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return {
    first_name: firstName || parts[0] || "Store",
    last_name: lastName || parts.slice(1).join(" ") || parts[0] || "Owner",
  };
}

export async function loadShopConnect(shopId: string): Promise<ShopConnect> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("shops")
    .select("bachs_account_id, bachs_payout_destination_status, bachs_payout_schedule_set")
    .eq("id", shopId)
    .maybeSingle();
  if (error) {
    if (isMissingRelation(error) || /bachs_account/i.test(error.message || "")) {
      return { accountId: "", destinationStatus: "", scheduleSet: false };
    }
    throw new Error(error.message);
  }
  return {
    accountId: String(data?.bachs_account_id || "").trim(),
    destinationStatus: String(data?.bachs_payout_destination_status || "").trim(),
    scheduleSet: Boolean(data?.bachs_payout_schedule_set),
  };
}

async function mirrorConnectOnPayments(shopId: string, connect: ShopConnect) {
  const db = supabaseAdmin();
  const { data } = await db.from("shop_settings").select("payments").eq("shop_id", shopId).maybeSingle();
  const pay = parsePayments(data?.payments);
  await db
    .from("shop_settings")
    .update({
      payments: {
        ...pay,
        provider: "bachs",
        bachs_account_id: connect.accountId,
        bachs_payout_destination_status: connect.destinationStatus,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("shop_id", shopId);
}

export function connectReady(connect: ShopConnect) {
  return Boolean(connect.accountId && connect.destinationStatus === "approved");
}

const RESERVED_EMAIL_HOSTS = new Set(["test", "example", "invalid", "localhost", "local", "onion", "arpa"]);

export function isMerchantEmail(value: string) {
  const email = value.trim().toLowerCase();
  if (!isValidEmail(email)) return false;
  const host = email.split("@")[1] || "";
  const tld = host.split(".").pop() || "";
  if (RESERVED_EMAIL_HOSTS.has(host) || RESERVED_EMAIL_HOSTS.has(tld)) return false;
  if (host === "example.com" || host === "example.net" || host === "example.org" || host.endsWith(".example.com")) return false;
  const domain = configuredAppDomain() || "yangaa.store";
  if (host === domain || host.endsWith(`.${domain}`)) return false;
  return true;
}

export function payoutContactEmail(
  shop: Pick<Shop, "email" | "customer_email">,
  accountEmail?: string | null,
  blocked: string[] = [],
) {
  const skip = new Set(blocked.map((value) => value.trim().toLowerCase()).filter(Boolean));
  const candidates = [shop.customer_email, shop.email, accountEmail];
  return (
    candidates
      .map((value) => String(value || "").trim())
      .find((value) => isMerchantEmail(value) && !skip.has(value.toLowerCase())) || ""
  );
}

async function platformOwnedEmails() {
  try {
    const me = await bachsRequest<{ email?: string; contact_email?: string }>({ method: "GET", path: "/v1/accounts/me" });
    return [me.email, me.contact_email].map((value) => String(value || "").trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export async function ensureShopConnectedAccount(shop: Shop) {
  if (!marketplaceBachsReady()) {
    return { connect: await loadShopConnect(shop.id), error: "Bachs API key is not configured." };
  }

  const existing = await loadShopConnect(shop.id);
  if (existing.accountId) return { connect: existing, error: "" };

  const account = await getAccount();
  const names = splitPersonName(account?.first_name, account?.last_name, shop.name);
  const email = payoutContactEmail(shop, account?.email, await platformOwnedEmails());
  if (!email) {
    return { connect: existing, error: "Add the store owner's own email in Store settings. Payouts cannot use a test address or the Yangaa login." };
  }

  const idempotencyKey = await persistIdempotencyKey("account", `${shop.id}:${email}`, `seller-account-${shop.id}:${email}`);
  try {
    const created = await bachsRequest<{ id?: string }>({
      method: "POST",
      path: "/v1/accounts",
      idempotencyKey,
      body: {
        contact_email: email,
        display_name: shop.name || "Store",
        first_name: names.first_name,
        last_name: names.last_name,
        country: "NG",
        entity_type: "individual",
        capabilities: { payouts: { requested: true } },
        responsibilities: { losses: { collector: "platform" } },
        dashboard: "none",
      },
    });
    const accountId = String(created.id || "").trim();
    if (!accountId) return { connect: existing, error: "Bachs did not return a connected account id." };

    const db = supabaseAdmin();
    await db
      .from("shops")
      .update({
        bachs_account_id: accountId,
        bachs_account_idempotency_key: idempotencyKey,
      })
      .eq("id", shop.id);

    const connect = { accountId, destinationStatus: existing.destinationStatus, scheduleSet: existing.scheduleSet };
    await mirrorConnectOnPayments(shop.id, connect);
    return { connect, error: "" };
  } catch (error) {
    const raw = error instanceof BachsApiError ? error.message : "Could not open a payout account.";
    const message = /not a valid email address|special-use or reserved|own email|company.?s domain/i.test(raw)
      ? "Add the store owner's own email in Store settings. Payouts cannot use a test address or the Yangaa login."
      : raw;
    return { connect: existing, error: message };
  }
}

export async function createPayoutDestinationLink(shop: Shop, origin?: string) {
  const ensured = await ensureShopConnectedAccount(shop);
  if (ensured.error) return { url: "", error: ensured.error };
  if (!ensured.connect.accountId) return { url: "", error: "Payout account is not ready yet." };

  const urls = bachsDashboardUrls(origin);
  try {
    const link = await bachsRequest<{ url?: string }>({
      method: "POST",
      path: `/v1/accounts/${ensured.connect.accountId}/account-links`,
      body: {
        type: "payout_destination",
        refresh_url: urls.bank_refresh_url,
        return_url: urls.bank_return_url,
      },
    });
    const url = String(link.url || "").trim();
    if (!url) return { url: "", error: "Bachs did not return a bank setup link." };
    return { url, error: "" };
  } catch (error) {
    const message = error instanceof BachsApiError ? error.message : "Could not open bank setup.";
    return { url: "", error: message };
  }
}

export async function markPayoutDestinationApproved(accountId: string) {
  const db = supabaseAdmin();
  const { data: shop } = await db.from("shops").select("id").eq("bachs_account_id", accountId).maybeSingle();
  if (!shop?.id) return;
  await db
    .from("shops")
    .update({ bachs_payout_destination_status: "approved" })
    .eq("id", shop.id);
  const connect = await loadShopConnect(shop.id);
  await mirrorConnectOnPayments(shop.id, { ...connect, destinationStatus: "approved" });
  await applyPayoutSchedule(shop.id, accountId, await shopPayoutMode(shop.id));
}

type BalanceSettings = {
  schedule_by_currency?: {
    NGN?: { interval?: string | null } | null;
  } | null;
};

export async function shopPayoutMode(shopId: string) {
  const { data } = await supabaseAdmin().from("shop_settings").select("payments").eq("shop_id", shopId).maybeSingle();
  const payments = data?.payments && typeof data.payments === "object" ? (data.payments as Record<string, unknown>) : {};
  return payments.bachs_auto_payout === true ? "daily" : "manual";
}

export async function applyPayoutSchedule(shopId: string, accountId: string, mode: "manual" | "daily") {
  if (!shopId || !accountId) return;
  const want = mode === "daily" ? "daily" : "manual";
  try {
    let interval = "";
    try {
      const current = await bachsRequest<BalanceSettings>({
        method: "GET",
        path: "/v1/balance_settings",
        accountId,
      });
      interval = String(current.schedule_by_currency?.NGN?.interval || "").toLowerCase();
    } catch {
      interval = "";
    }
    if (interval !== want) {
      await bachsRequest({
        method: "POST",
        path: "/v1/balance_settings",
        accountId,
        body: {
          schedule_by_currency: {
            NGN: want === "daily" ? { interval: "daily", anchor_hour_utc: 16 } : { interval: "manual" },
          },
        },
      });
    }
    await supabaseAdmin().from("shops").update({ bachs_payout_schedule_set: true }).eq("id", shopId);
  } catch (error) {
    console.error("[bachs] payout schedule", error instanceof Error ? error.message : "failed");
  }
}

/** Live NGN balance on this store’s Bachs account. This is not the sum of sales. */
export async function readShopNgnBalance(shopId: string) {
  const connect = await loadShopConnect(shopId);
  if (!connect.accountId) return null;
  const body = await bachsRequest<{
    balances?: Array<{ currency?: string; available_balance?: string; pending_balance?: string }>;
  }>({ method: "GET", path: "/v1/balances", accountId: connect.accountId });
  const row = (body.balances || []).find((item) => String(item.currency || "").toUpperCase() === "NGN");
  return {
    available: bachsAmountToKobo(row?.available_balance),
    pending: bachsAmountToKobo(row?.pending_balance),
  };
}
