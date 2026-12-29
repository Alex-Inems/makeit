import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { formatMoney } from "@/lib/shop/money";
import { listAllProductReviews, listShopReviews, reviewSummary } from "@/lib/shop/engagement";
import { orderProfit } from "@/lib/shop/profit";
import { loadCostLookup } from "@/lib/shop/profit-lookup";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [ordersRes, customersRes, visitsRes, discountsRes, shopReviews, productReviews] = await Promise.all([
      db
        .from("orders")
        .select("id, name, email, total_price, created_at, financial_status, order_line_items(title, quantity, price, product_id, variant_id)")
        .eq("shop_id", shop.id)
        .order("created_at", { ascending: false })
        .limit(500),
      db.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shop.id),
      db.from("shop_visits").select("id", { count: "exact", head: true }).eq("shop_id", shop.id),
      db.from("discounts").select("id, discount_codes(usage_count)").eq("shop_id", shop.id),
      listShopReviews(shop.id, 20),
      listAllProductReviews(shop.id, 20),
    ]);

    if (ordersRes.error) return shopError(ordersRes.error);
    if (customersRes.error) return shopError(customersRes.error);

    const orders = ordersRes.data ?? [];
    const paid = orders.filter((row) => row.financial_status === "paid");
    const lookup = await loadCostLookup(shop.id);
    const sales = paid.reduce((sum, row) => sum + (row.total_price ?? 0), 0);
    const weekSales = paid
      .filter((row) => row.created_at >= weekAgo)
      .reduce((sum, row) => sum + (row.total_price ?? 0), 0);
    const weekOrders = paid.filter((row) => row.created_at >= weekAgo).length;
    const earnings = paid.reduce(
      (sum, row) => {
        const lines = Array.isArray(row.order_line_items) ? row.order_line_items : [];
        const money = orderProfit(Number(row.total_price || 0), lines, lookup);
        return {
          cost: sum.cost + money.cost,
          fee: sum.fee + money.fee,
          profit: sum.profit + money.profit,
        };
      },
      { cost: 0, fee: 0, profit: 0 },
    );

    const productMap = new Map<string, { title: string; quantity: number; sales: number; cost: number; profit: number }>();
    for (const order of paid) {
      const lines = Array.isArray(order.order_line_items) ? order.order_line_items : [];
      for (const line of lines) {
        const key = String(line.product_id || line.title || "item");
        const current = productMap.get(key) || { title: String(line.title || "Product"), quantity: 0, sales: 0, cost: 0, profit: 0 };
        const qty = Number(line.quantity || 0);
        const lineSales = Number(line.price || 0) * qty;
        const lineMoney = orderProfit(lineSales, [line], lookup);
        current.quantity += qty;
        current.sales += lineSales;
        current.cost += lineMoney.cost;
        current.profit += lineMoney.profit;
        productMap.set(key, current);
      }
    }
    const topProducts = [...productMap.values()].sort((a, b) => b.sales - a.sales).slice(0, 8);

    const couponUses = (discountsRes.data ?? []).reduce((sum, row) => {
      const codes = Array.isArray(row.discount_codes) ? row.discount_codes : [];
      return sum + codes.reduce((inner, code) => inner + Number(code.usage_count || 0), 0);
    }, 0);

    const reviews = [
      ...shopReviews.map((row) => ({ ...row, kind: "shop" as const, product_title: null as string | null })),
      ...productReviews.map((row) => ({ ...row, kind: "product" as const })),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const summary = reviewSummary([...shopReviews, ...productReviews]);
    const visitsUnavailable = Boolean(visitsRes.error && isMissingRelation(visitsRes.error));

    return Response.json({
      currency: shop.currency || "NGN",
      stats: {
        sales,
        salesLabel: formatMoney(sales, shop.currency),
        weekSalesLabel: formatMoney(weekSales, shop.currency),
        cost: earnings.cost,
        costLabel: formatMoney(earnings.cost, shop.currency),
        fee: earnings.fee,
        feeLabel: formatMoney(earnings.fee, shop.currency),
        profit: earnings.profit,
        profitLabel: formatMoney(earnings.profit, shop.currency),
        orders: paid.length,
        weekOrders,
        customers: customersRes.count ?? 0,
        visits: visitsUnavailable ? 0 : visitsRes.count ?? 0,
        visitsUnavailable,
        coupons: discountsRes.data?.length ?? 0,
        couponUses,
        reviewCount: summary.count,
        reviewAverage: summary.average,
      },
      topProducts: topProducts.map((row) => ({
        ...row,
        salesLabel: formatMoney(row.sales, shop.currency),
        profitLabel: formatMoney(row.profit, shop.currency),
      })),
      recentOrders: paid.slice(0, 8).map((row) => {
        const lines = Array.isArray(row.order_line_items) ? row.order_line_items : [];
        const money = orderProfit(Number(row.total_price || 0), lines, lookup);
        return {
          id: row.id,
          name: row.name,
          email: row.email,
          totalLabel: formatMoney(row.total_price ?? 0, shop.currency),
          profitLabel: formatMoney(money.profit, shop.currency),
          created_at: row.created_at,
        };
      }),
      reviews: reviews.slice(0, 12),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
