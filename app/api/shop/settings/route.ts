import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { parsePayments, redactPaymentsForClient } from "@/lib/shop/payments";
import { envPaystackWebhookSecrets, paystackDashboardUrls } from "@/lib/shop/paystack";
import { ensureShopSubaccount, resolvePaystackAccount } from "@/lib/shop/paystack-subaccount";
import { marketplacePaystackReady, platformFeePercent } from "@/lib/shop/platform-fee";
import { getShop } from "@/lib/shop/shop";

function settingsForClient(settings: Record<string, unknown> | null | undefined) {
  if (!settings) return settings;
  if (!("payments" in settings)) return settings;
  return { ...settings, payments: redactPaymentsForClient(settings.payments) };
}

function paystackDashboard() {
  const urls = paystackDashboardUrls();
  return {
    ...urls,
    webhook_secret_configured: envPaystackWebhookSecrets().length > 0,
    platform_public_configured: Boolean(process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY?.trim()),
    platform_secret_configured: Boolean(process.env.PAYSTACK_SECRET_KEY?.trim()),
    marketplace_ready: marketplacePaystackReady(),
    platform_fee_percent: platformFeePercent(),
    developers_url: "https://dashboard.paystack.com/#/settings/developer",
    developers_v2_url: "https://dashboard.paystack.com/v2/settings/developer",
  };
}

async function linkPayoutAccount(input: {
  shopId: string;
  shopName: string;
  shopEmail?: string | null;
  payments: ReturnType<typeof parsePayments>;
}) {
  let payments = { ...input.payments };
  if (!marketplacePaystackReady()) return { payments, error: "" };
  if (!payments.settlement_bank_code || !payments.account_number) return { payments, error: "" };

  if (!payments.account_name) {
    const resolved = await resolvePaystackAccount(payments.account_number, payments.settlement_bank_code);
    if (!resolved.ok) return { payments, error: resolved.error };
    payments.account_name = resolved.account_name;
    payments.account_number = resolved.account_number;
  }

  try {
    payments = await ensureShopSubaccount({
      shopName: input.shopName,
      shopEmail: input.shopEmail,
      payments,
    });
  } catch (error) {
    return {
      payments,
      error: error instanceof Error ? error.message : "Could not link this payout account on Paystack.",
    };
  }

  const db = supabaseAdmin();
  await db
    .from("shop_settings")
    .update({ payments, updated_at: new Date().toISOString() })
    .eq("shop_id", input.shopId);
  return { payments, error: "" };
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    let current = settings as Record<string, unknown> | null;
    const pay = parsePayments(current?.payments);
    if (
      marketplacePaystackReady() &&
      pay.settlement_bank_code &&
      pay.account_number &&
      !pay.paystack_subaccount_code
    ) {
      const linked = await linkPayoutAccount({
        shopId: shop.id,
        shopName: String(shop.name || "Store"),
        shopEmail: shop.email,
        payments: pay,
      });
      if (!linked.error && current) current = { ...current, payments: linked.payments };
    }
    return Response.json({
      shop,
      settings: settingsForClient(current),
      paystack: paystackDashboard(),
    });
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
      const { error } = await db.from("shops").update({ ...body.shop, updated_at: new Date().toISOString() }).eq("id", shop.id);
      if (error) return shopError(error);
    }

    let pendingSubaccount: ReturnType<typeof parsePayments> | null = null;

    if (body.settings) {
      const { data: existing } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
      const incoming = body.settings as Record<string, unknown>;
      const brand =
        incoming.brand && typeof incoming.brand === "object"
          ? { ...(((existing?.brand as object) || {}) as Record<string, unknown>), ...(incoming.brand as Record<string, unknown>) }
          : incoming.brand;

      let payments = incoming.payments;
      if (payments && typeof payments === "object") {
        const prev = parsePayments(existing?.payments);
        const nextPay = parsePayments(payments);
        if (!nextPay.paystack_secret_key) nextPay.paystack_secret_key = prev.paystack_secret_key;
        if (!nextPay.paystack_subaccount_code) nextPay.paystack_subaccount_code = prev.paystack_subaccount_code;
        payments = nextPay;
        pendingSubaccount = nextPay;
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

    if (pendingSubaccount) {
      const linked = await linkPayoutAccount({
        shopId: shop.id,
        shopName: String(shop.name || "Store"),
        shopEmail: shop.email,
        payments: pendingSubaccount,
      });
      if (linked.error) {
        const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
        return Response.json(
          {
            error: linked.error,
            shop: await getShop(),
            settings: settingsForClient(settings as Record<string, unknown> | null),
          },
          { status: 400 },
        );
      }
    }

    const fresh = await getShop();
    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    const ms = Date.now() - started;
    return Response.json({
      shop: fresh,
      settings: settingsForClient(settings as Record<string, unknown> | null),
      timing_ms: ms,
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
