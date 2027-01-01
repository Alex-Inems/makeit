import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { parsePayments, redactPaymentsForClient } from "@/lib/shop/payments";
import { bachsDashboardUrls, bachsWebhookSecrets, marketplaceBachsReady } from "@/lib/shop/bachs";
import { applyPayoutSchedule, connectReady, ensureShopConnectedAccount, isMerchantEmail, loadShopConnect, shopPayoutMode } from "@/lib/shop/bachs-accounts";
import { platformFeePercent } from "@/lib/shop/platform-fee";
import { forgetShop, getShop } from "@/lib/shop/shop";
import { getAccount } from "@/lib/auth/account";

const SECRET_FIELD = /token|secret|password|api_key|bot_token|^key$/i;

function mergeBrand(existing: Record<string, unknown>, incoming: Record<string, unknown>) {
  const next = { ...existing, ...incoming };
  if (!incoming.integrations || typeof incoming.integrations !== "object") return next;
  const prevIntegrations = (existing.integrations && typeof existing.integrations === "object" ? existing.integrations : {}) as Record<string, Record<string, unknown>>;
  const incomingIntegrations = incoming.integrations as Record<string, Record<string, unknown>>;
  const integrations = { ...prevIntegrations };
  for (const [key, value] of Object.entries(incomingIntegrations)) {
    const before = prevIntegrations[key] && typeof prevIntegrations[key] === "object" ? prevIntegrations[key] : {};
    const patch = value && typeof value === "object" ? { ...before, ...value } : {};
    for (const [field, raw] of Object.entries(patch)) {
      if (SECRET_FIELD.test(field) && !String(raw || "").trim()) patch[field] = before[field] || "";
    }
    integrations[key] = patch;
  }
  next.integrations = integrations;
  return next;
}

function settingsForClient(settings: Record<string, unknown> | null | undefined) {
  if (!settings) return settings;
  const next = { ...settings };
  if ("payments" in next) next.payments = redactPaymentsForClient(next.payments);
  const brand = next.brand && typeof next.brand === "object" ? { ...(next.brand as Record<string, unknown>) } : null;
  const integrations = brand?.integrations && typeof brand.integrations === "object" ? { ...(brand.integrations as Record<string, unknown>) } : null;
  if (brand && integrations) {
    for (const [name, value] of Object.entries(integrations)) {
      if (!value || typeof value !== "object") continue;
      const row = { ...(value as Record<string, unknown>) };
      for (const field of Object.keys(row)) {
        if (name === "api-key") continue;
        if (!SECRET_FIELD.test(field)) continue;
        row[`${field}_saved`] = Boolean(String(row[field] || "").trim());
        delete row[field];
      }
      integrations[name] = row;
    }
    brand.integrations = integrations;
    next.brand = brand;
  }
  return next;
}

function bachsDashboard(connect: { accountId: string; destinationStatus: string; scheduleSet: boolean }) {
  const urls = bachsDashboardUrls();
  return {
    ...urls,
    webhook_secret_configured: bachsWebhookSecrets().length > 0,
    platform_key_configured: marketplaceBachsReady(),
    marketplace_ready: marketplaceBachsReady() && connectReady(connect),
    platform_fee_percent: platformFeePercent(),
    account_configured: Boolean(connect.accountId),
    bank_approved: connect.destinationStatus === "approved",
    payout_schedule_set: connect.scheduleSet,
    developers_url: "https://docs.bachs.io/guides/webhooks/overview",
  };
}

const settingsBodyCache = new Map<string, { at: number; body: unknown }>();
const SETTINGS_MS = 20_000;

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const cached = settingsBodyCache.get(shop.id);
    if (cached && Date.now() - cached.at < SETTINGS_MS) return Response.json(cached.body);
    const account = await getAccount();
    let connect = marketplaceBachsReady() ? (await ensureShopConnectedAccount(shop)).connect : await loadShopConnect(shop.id);
    if (connect.accountId && connect.destinationStatus === "approved" && !connect.scheduleSet) {
      await applyPayoutSchedule(shop.id, connect.accountId, await shopPayoutMode(shop.id));
      connect = await loadShopConnect(shop.id);
    }
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    const current = settings as Record<string, unknown> | null;
    if (current && current.payments) {
      const pay = parsePayments(current.payments);
      current.payments = {
        ...pay,
        bachs_account_id: connect.accountId || pay.bachs_account_id,
        bachs_payout_destination_status: connect.destinationStatus || pay.bachs_payout_destination_status,
      };
    }
    const body = {
      shop,
      account: account ? { first_name: account.first_name, last_name: account.last_name, email: account.email } : null,
      settings: settingsForClient(current),
      bachs: bachsDashboard(connect),
    };
    settingsBodyCache.set(shop.id, { at: Date.now(), body });
    return Response.json(body);
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
  const started = Date.now();
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = await request.json();
    const db = supabaseAdmin();
    if (body.shop) {
      if ("email" in body.shop) {
        const email = String(body.shop.email || "").trim().toLowerCase();
        if (!isMerchantEmail(email)) {
          return Response.json(
            { error: "Use the store owner's own email. Test addresses and Yangaa addresses cannot take payouts." },
            { status: 400 },
          );
        }
        body.shop.email = email;
        body.shop.customer_email = email;
      }
      const { error } = await db.from("shops").update({ ...body.shop, updated_at: new Date().toISOString() }).eq("id", shop.id);
      if (error) return shopError(error);
    }

    if (body.settings) {
      const { data: existing } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
      const incoming = body.settings as Record<string, unknown>;
      const prevBrand = ((existing?.brand as object) || {}) as Record<string, unknown>;
      const brand =
        incoming.brand && typeof incoming.brand === "object"
          ? mergeBrand(prevBrand, incoming.brand as Record<string, unknown>)
          : incoming.brand;

      let payments = incoming.payments;
      if (payments && typeof payments === "object") {
        const prev = parsePayments(existing?.payments);
        const nextPay = parsePayments(payments);
        if (!nextPay.paystack_secret_key) nextPay.paystack_secret_key = prev.paystack_secret_key;
        if (!nextPay.paystack_subaccount_code) nextPay.paystack_subaccount_code = prev.paystack_subaccount_code;
        const connect = await loadShopConnect(shop.id);
        nextPay.bachs_account_id = connect.accountId || prev.bachs_account_id;
        nextPay.bachs_payout_destination_status = connect.destinationStatus || prev.bachs_payout_destination_status;
        nextPay.provider = "bachs";
        payments = nextPay;
      }

      const next = {
        ...(existing ?? {}),
        ...incoming,
        ...(brand !== undefined ? { brand } : {}),
        ...(payments !== undefined ? { payments } : {}),
        shop_id: shop.id,
        updated_at: new Date().toISOString(),
      };
      const { error } = await db.from("shop_settings").upsert(next);
      if (error) return shopError(error);
    }

    forgetShop(shop.id);
    settingsBodyCache.delete(shop.id);
    const fresh = await getShop();
    if (marketplaceBachsReady()) {
      await ensureShopConnectedAccount(fresh);
    }

    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    let connect = await loadShopConnect(shop.id);
    if (connect.accountId && connect.destinationStatus === "approved" && !connect.scheduleSet) {
      await applyPayoutSchedule(shop.id, connect.accountId, await shopPayoutMode(shop.id));
      connect = await loadShopConnect(shop.id);
    }
    const ms = Date.now() - started;
    return Response.json({
      shop: fresh,
      settings: settingsForClient(settings as Record<string, unknown> | null),
      bachs: bachsDashboard(connect),
      timing_ms: ms,
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
