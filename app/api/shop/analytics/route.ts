import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { formatMoney } from "@/lib/shop/money";
import { fingerprintGuest } from "@/lib/shop/customer-auth";
import { buildTopPages, buildVisitTrend, buildVisitorRollup } from "@/lib/shop/analytics-agg";

function startOfUtcDay(d = new Date()) {
  const next = new Date(d);
  next.setUTCHours(0, 0, 0, 0);
  return next.toISOString();
}

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const url = new URL(request.url);
    const shopperPage = Math.max(1, Number(url.searchParams.get("shoppers_page") || 1) || 1);
    const guestPage = Math.max(1, Number(url.searchParams.get("guests_page") || 1) || 1);
    const pageSize = 12;

    const now = new Date();
    const todayStart = startOfUtcDay(now);
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const windowStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString();

    const [orders, customers, visitsTodayRes, visitsWeekRes, visitsTotalRes, windowVisits] = await Promise.all([
      db
        .from("orders")
        .select("id, total_price, created_at, financial_status")
        .eq("shop_id", shop.id)
        .eq("financial_status", "paid")
        .order("created_at", { ascending: false })
        .limit(500),
      db
        .from("customers")
        .select("id, email, first_name, last_name, phone, orders_count, total_spent, created_at")
        .eq("shop_id", shop.id)
        .order("created_at", { ascending: false })
        .limit(200),
      db.from("shop_visits").select("id", { count: "exact", head: true }).eq("shop_id", shop.id).gte("created_at", todayStart),
      db.from("shop_visits").select("id", { count: "exact", head: true }).eq("shop_id", shop.id).gte("created_at", weekAgo),
      db.from("shop_visits").select("id", { count: "exact", head: true }).eq("shop_id", shop.id),
      db
        .from("shop_visits")
        .select("guest_token, customer_id, path, created_at")
        .eq("shop_id", shop.id)
        .gte("created_at", windowStart)
        .order("created_at", { ascending: false })
        .limit(8000),
    ]);

    const visitsMissing =
      (visitsTodayRes.error && isMissingRelation(visitsTodayRes.error)) ||
      (visitsWeekRes.error && isMissingRelation(visitsWeekRes.error)) ||
      (visitsTotalRes.error && isMissingRelation(visitsTotalRes.error)) ||
      (windowVisits.error && isMissingRelation(windowVisits.error));

    if (visitsMissing) {
      return Response.json({
        stats: {
          salesLabel: formatMoney((orders.data ?? []).reduce((sum, row) => sum + (row.total_price ?? 0), 0), shop.currency),
          orderCount: orders.data?.length ?? 0,
          customerCount: customers.data?.length ?? 0,
          visitsToday: 0,
          visitsWeek: 0,
          visitsTotal: 0,
          uniqueVisitors: 0,
          uniqueCustomers: 0,
          uniqueGuests: 0,
          visitsUnavailable: true,
        },
        trend: [],
        pages: [],
        shoppers: [],
        guests: [],
        pagination: { shoppers: { page: 1, pageSize, total: 0 }, guests: { page: 1, pageSize, total: 0 } },
        customers: customers.data ?? [],
      });
    }

    if (
      orders.error ||
      customers.error ||
      visitsTodayRes.error ||
      visitsWeekRes.error ||
      visitsTotalRes.error ||
      windowVisits.error
    ) {
      return shopError(
        orders.error ||
          customers.error ||
          visitsTodayRes.error ||
          visitsWeekRes.error ||
          visitsTotalRes.error ||
          windowVisits.error,
      );
    }

    const visitRows = windowVisits.data ?? [];
    const weekRows = visitRows.filter((row) => row.created_at >= weekAgo);
    const rollup = buildVisitorRollup(weekRows, customers.data ?? [], fingerprintGuest);
    const trend = buildVisitTrend(visitRows, 14);
    const pages = buildTopPages(weekRows, 12);

    const shopperStart = (shopperPage - 1) * pageSize;
    const guestStart = (guestPage - 1) * pageSize;
    const shoppers = rollup.shoppers.slice(shopperStart, shopperStart + pageSize);
    const guests = rollup.guests.slice(guestStart, guestStart + pageSize);

    const sales = (orders.data ?? []).reduce((sum, row) => sum + (row.total_price ?? 0), 0);

    return Response.json({
      stats: {
        salesLabel: formatMoney(sales, shop.currency),
        orderCount: orders.data?.length ?? 0,
        customerCount: customers.data?.length ?? 0,
        visitsToday: visitsTodayRes.count ?? 0,
        visitsWeek: visitsWeekRes.count ?? 0,
        visitsTotal: visitsTotalRes.count ?? 0,
        uniqueVisitors: rollup.uniqueVisitors,
        uniqueCustomers: rollup.uniqueCustomers,
        uniqueGuests: rollup.uniqueGuests,
        visitsUnavailable: false,
        windowDays: 14,
      },
      trend,
      pages,
      shoppers,
      guests,
      pagination: {
        shoppers: { page: shopperPage, pageSize, total: rollup.shoppers.length },
        guests: { page: guestPage, pageSize, total: rollup.guests.length },
      },
      customers: customers.data ?? [],
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
