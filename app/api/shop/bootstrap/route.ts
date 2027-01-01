import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAccount } from "@/lib/auth/account";
import { getAccountVerification } from "@/lib/auth/email-verification";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { formatMoney } from "@/lib/shop/money";
import { needsOnboarding } from "@/lib/shop/onboarding";

const bootCache = new Map<string, { at: number; body: unknown }>();
const BOOT_MS = 15_000;

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const account = await getAccount();
  try {
    let shop;
    try {
      shop = await getShop();
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!/no shop yet/i.test(message) || !account) throw error;
      const verification = await getAccountVerification(account.id);
      return Response.json({
        shop: null,
        account,
        stats: {
          productCount: 0,
          customerCount: 0,
          openCheckouts: 0,
          ordersToFulfill: 0,
          salesLabel: formatMoney(0),
          fulfillLabel: formatMoney(0),
        },
        recentOrders: [],
        onboarding: { needed: false },
        emailVerification: {
          verified: verification.verified,
          email: verification.email || account.email || "",
        },
      });
    }
    const cachedBoot = bootCache.get(shop.id);
    if (cachedBoot && Date.now() - cachedBoot.at < BOOT_MS) return Response.json(cachedBoot.body);
    const db = supabaseAdmin();
    const [orders, products, customers, checkouts, paidSales, unfulfilled, settings, verification] = await Promise.all([
      db.from("orders").select("id, name, email, total_price, financial_status, fulfillment_status, created_at").eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(5),
      db.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shop.id),
      db.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shop.id),
      db.from("checkouts").select("id", { count: "exact", head: true }).eq("shop_id", shop.id).eq("status", "open"),
      db.from("orders").select("total_price").eq("shop_id", shop.id).eq("financial_status", "paid"),
      db
        .from("orders")
        .select("id, total_price")
        .eq("shop_id", shop.id)
        .eq("status", "open")
        .eq("financial_status", "paid")
        .eq("fulfillment_status", "unfulfilled"),
      db.from("shop_settings").select("onboarding").eq("shop_id", shop.id).maybeSingle(),
      account ? getAccountVerification(account.id) : Promise.resolve({ verified: true, email: "" }),
    ]);
    const err = orders.error || products.error || customers.error || paidSales.error || unfulfilled.error;
    if (err && isMissingRelation(err)) {
      return Response.json({ error: "Commerce tables are missing. Run the MAKEIT SQL migrations in the editor." }, { status: 503 });
    }
    const sales = (paidSales.data ?? []).reduce((sum, order) => sum + (order.total_price ?? 0), 0);
    const fulfillTotal = (unfulfilled.data ?? []).reduce((sum, order) => sum + (order.total_price ?? 0), 0);
    const body = {
      shop,
      account,
      stats: {
        productCount: products.count ?? 0,
        customerCount: customers.count ?? 0,
        openCheckouts: checkouts.count ?? 0,
        ordersToFulfill: unfulfilled.data?.length ?? 0,
        salesLabel: formatMoney(sales, shop.currency),
        fulfillLabel: formatMoney(fulfillTotal, shop.currency),
      },
      recentOrders: orders.data ?? [],
      onboarding: { needed: needsOnboarding(settings.data?.onboarding) },
      emailVerification: {
        verified: verification.verified,
        email: verification.email || account?.email || "",
      },
    };
    bootCache.set(shop.id, { at: Date.now(), body });
    return Response.json(body);
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
