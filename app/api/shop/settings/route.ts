import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { parsePayments, redactPaymentsForClient } from "@/lib/shop/payments";
import { envPaystackWebhookSecrets, paystackDashboardUrls } from "@/lib/shop/paystack";
import { ensureShopSubaccount } from "@/lib/shop/paystack-subaccount";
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

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    return Response.json({
      shop,
      settings: settingsForClient(settings as Record<string, unknown> | null),
      paystack: paystackDashboard(),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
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
        // Empty secret in the form means "keep existing", never wipe or echo the key.
        if (!nextPay.paystack_secret_key) nextPay.paystack_secret_key = prev.paystack_secret_key;
        if (!nextPay.paystack_subaccount_code) nextPay.paystack_subaccount_code = prev.paystack_subaccount_code;
        // Create/update Paystack subaccount so Card/OPay settles to this store (platform keeps fee %).
        try {
          payments = await ensureShopSubaccount({
            shopName: String(shop.name || "Store"),
            shopEmail: shop.email,
            payments: nextPay,
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not link payout account";
          return Response.json({ error: message }, { status: 400 });
        }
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
    const fresh = await getShop();
    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    return Response.json({
      shop: fresh,
      settings: settingsForClient(settings as Record<string, unknown> | null),
      paystack: paystackDashboard(),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
