import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { formatMoney } from "@/lib/shop/money";
import { fingerprintGuest } from "@/lib/shop/customer-auth";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [orders, customers, visits, recentVisits] = await Promise.all([
      db
        .from("orders")
        .select("id, total_price, created_at")
        .eq("shop_id", shop.id)
        .order("created_at", { ascending: false })
        .limit(200),
      db
        .from("customers")
        .select("id, email, first_name, last_name, phone, orders_count, total_spent, created_at")
        .eq("shop_id", shop.id)
        .order("created_at", { ascending: false })
        .limit(100),
      db.from("shop_visits").select("id, guest_token, customer_id, path, created_at").eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(2000),
      db.from("shop_visits").select("id", { count: "exact", head: true }).eq("shop_id", shop.id).gte("created_at", dayAgo),
    ]);

    if (visits.error && isMissingRelation(visits.error)) {
      return Response.json({
        stats: {
          salesLabel: formatMoney((orders.data ?? []).reduce((sum, row) => sum + (row.total_price ?? 0), 0), shop.currency),
          orderCount: orders.data?.length ?? 0,
          customerCount: customers.data?.length ?? 0,
          visitsToday: 0,
          visitsWeek: 0,
          uniqueVisitors: 0,
          visitsUnavailable: true,
        },
        customers: customers.data ?? [],
        visitors: [],
      });
    }
    if (orders.error || customers.error || visits.error) {
      return shopError(orders.error || customers.error || visits.error);
    }

    const visitRows = visits.data ?? [];
    const visitsWeek = visitRows.filter((row) => row.created_at >= weekAgo).length;
    const uniqueKeys = new Set(
      visitRows.map((row) => (row.customer_id ? `c:${row.customer_id}` : `g:${row.guest_token || ""}`)).filter((key) => key !== "g:"),
    );

    const customerMap = new Map((customers.data ?? []).map((row) => [row.id, row]));
    const visitorStats = new Map<
      string,
      {
        key: string;
        label: string;
        email: string | null;
        phone: string | null;
        customerId: string | null;
        visits: number;
        lastVisit: string;
      }
    >();

    for (const row of visitRows) {
      const key = row.customer_id ? `c:${row.customer_id}` : `g:${row.guest_token || ""}`;
      if (key === "g:") continue;
      const customer = row.customer_id ? customerMap.get(row.customer_id) : null;
      const current = visitorStats.get(key);
      if (current) {
        current.visits += 1;
        if (row.created_at > current.lastVisit) current.lastVisit = row.created_at;
      } else {
        const name = customer
          ? [customer.first_name, customer.last_name].filter(Boolean).join(" ").trim() || customer.email || "Customer"
          : `Guest ${fingerprintGuest(row.guest_token || "anon")}`;
        visitorStats.set(key, {
          key,
          label: name,
          email: customer?.email ?? null,
          phone: customer?.phone ?? null,
          customerId: row.customer_id,
          visits: 1,
          lastVisit: row.created_at,
        });
      }
    }

    const visitors = Array.from(visitorStats.values())
      .sort((a, b) => b.visits - a.visits || b.lastVisit.localeCompare(a.lastVisit))
      .slice(0, 40);

    const sales = (orders.data ?? []).reduce((sum, row) => sum + (row.total_price ?? 0), 0);

    return Response.json({
      stats: {
        salesLabel: formatMoney(sales, shop.currency),
        orderCount: orders.data?.length ?? 0,
        customerCount: customers.data?.length ?? 0,
        visitsToday: recentVisits.count ?? 0,
        visitsWeek,
        uniqueVisitors: uniqueKeys.size,
        visitsUnavailable: false,
      },
      customers: customers.data ?? [],
      visitors,
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
