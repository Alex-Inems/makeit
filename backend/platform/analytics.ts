import "server-only";

import { connection } from "next/server";
import { bachsFeeKobo, YANGAA_FEE_RATE } from "@/lib/shop/price-fees";
import { formatMoney } from "@/lib/shop/money";
import { isMissingRelation } from "@/lib/shop/shop";
import { shopDomainColumn, normalizeShopRows } from "@/lib/shop/domain-column";
import { storefrontPath } from "@/lib/shop/url";
import { supabaseAdmin } from "@/lib/supabase/admin";

type ShopRow = {
  id: string;
  name: string;
  shop_domain: string;
  primary_domain: string | null;
  email: string;
  plan: string;
  city: string | null;
  created_at: string;
};

export type StoreRank = {
  id: string;
  name: string;
  domain: string;
  href: string;
  visits: number;
  orders: number;
  sales: number;
  salesLabel: string;
  earnings: number;
  earningsLabel: string;
  plan: string;
};

export type PlatformAnalytics = {
  generatedAt: string;
  stores: { total: number; today: number; week: number; month: number };
  users: { total: number; today: number; week: number };
  visits: { total: number; today: number; week: number; unavailable: boolean };
  orders: {
    total: number;
    paid: number;
    pending: number;
    sales: number;
    salesLabel: string;
    salesToday: number;
    salesTodayLabel: string;
    salesWeek: number;
    salesWeekLabel: string;
    salesMonth: number;
    salesMonthLabel: string;
  };
  earnings: {
    total: number;
    totalLabel: string;
    today: number;
    todayLabel: string;
    week: number;
    weekLabel: string;
    month: number;
    monthLabel: string;
    merchantShare: number;
    merchantShareLabel: string;
    pendingPayouts: number;
    pendingPayoutsLabel: string;
    availablePayouts: number;
    availablePayoutsLabel: string;
    recordedGross: number;
    recordedGrossLabel: string;
    paidOrdersWithoutLedger: number;
    bachsFees: number;
    bachsFeesLabel: string;
  };
  products: { total: number; active: number };
  customers: { total: number };
  plans: Array<{ plan: string; count: number }>;
  bestByVisits: StoreRank[];
  bestBySales: StoreRank[];
  bestByEarnings: StoreRank[];
  storesDirectory: Array<StoreRank & { email: string; city: string | null; createdAt: string; createdLabel: string }>;
  recentStores: Array<StoreRank & { email: string; city: string | null; createdAt: string; createdLabel: string }>;
  merchants: Array<{ id: string; name: string; email: string; stores: number; createdAt: string; joinedLabel: string }>;
  allMerchants: Array<{ id: string; name: string; email: string; stores: number; createdAt: string; joinedLabel: string }>;
  recentOrders: Array<{
    id: string;
    shopId: string;
    name: string;
    shopName: string;
    email: string | null;
    status: string;
    totalLabel: string;
    createdAt: string;
    createdLabel: string;
  }>;
  allOrders: Array<{
    id: string;
    shopId: string;
    name: string;
    shopName: string;
    email: string | null;
    status: string;
    totalLabel: string;
    createdAt: string;
    createdLabel: string;
  }>;
  visitTrend: Array<{ day: string; label: string; count: number }>;
  salesTrend: Array<{ day: string; label: string; sales: number; salesLabel: string; earnings: number }>;
};

function keptAfterBachs(gross: number, fee: number) {
  const recorded = Math.max(0, Math.round(fee));
  const bachs = Math.min(recorded, bachsFeeKobo(gross));
  return { bachs, yangaa: recorded - bachs };
}

function startOfUtcDay(d = new Date()) {
  const next = new Date(d);
  next.setUTCHours(0, 0, 0, 0);
  return next;
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function inWindow(iso: string, start: Date) {
  return new Date(iso).getTime() >= start.getTime();
}

async function countRows(table: string, filter?: { column: string; eq: string }) {
  const db = supabaseAdmin();
  let query = db.from(table).select("id", { count: "exact", head: true });
  if (filter) query = query.eq(filter.column, filter.eq);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

async function selectAll<T>(table: string, columns: string, orderBy = "id") {
  const db = supabaseAdmin();
  const size = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await db.from(table).select(columns).order(orderBy).range(from, from + size - 1);
    if (error) throw error;
    const chunk = (data ?? []) as T[];
    rows.push(...chunk);
    if (chunk.length < size) break;
  }
  return rows;
}

async function selectAllOrEmpty<T>(table: string, columns: string, orderBy = "id") {
  try {
    return await selectAll<T>(table, columns, orderBy);
  } catch (error) {
    if (isMissingRelation(error as { message?: string })) return [] as T[];
    const message = String((error as { message?: string })?.message || "");
    if (/does not exist|schema cache/i.test(message)) return [] as T[];
    throw error;
  }
}

function money(kobo: number) {
  return formatMoney(kobo);
}

function dayStamp(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function storeCard(
  shop: ShopRow,
  visitsByShop: Map<string, number>,
  ordersByShop: Map<string, { orders: number; sales: number; earnings: number }>,
  host?: string | null,
): StoreRank {
  const sales = ordersByShop.get(shop.id)?.sales ?? 0;
  const earnings = ordersByShop.get(shop.id)?.earnings ?? 0;
  return {
    id: shop.id,
    name: shop.name,
    domain: shop.shop_domain,
    href: storefrontPath(shop, "", host),
    visits: visitsByShop.get(shop.id) ?? 0,
    orders: ordersByShop.get(shop.id)?.orders ?? 0,
    sales,
    salesLabel: money(sales),
    earnings,
    earningsLabel: money(earnings),
    plan: shop.plan || "trial",
  };
}

export async function loadPlatformAnalytics(host?: string | null): Promise<PlatformAnalytics> {
  await connection();
  const now = new Date();
  const today = startOfUtcDay(now);
  const week = daysAgo(7);
  const month = daysAgo(30);
  const trendStart = daysAgo(13);
  trendStart.setUTCHours(0, 0, 0, 0);

  const domainCol = await shopDomainColumn();
  const shopSelect =
    domainCol === "myshopify_domain"
      ? "id, name, myshopify_domain, primary_domain, email, plan, city, created_at"
      : "id, name, shop_domain, primary_domain, email, plan, city, created_at";

  const [shopsRaw, accounts, links, visitRows, orderRows, ledgerRows, productCount, activeProductCount, customerCount] =
    await Promise.all([
      selectAll<Record<string, unknown>>("shops", shopSelect),
      selectAll<{ id: string; email: string; first_name: string | null; last_name: string | null; created_at: string }>(
        "accounts",
        "id, email, first_name, last_name, created_at",
      ),
      selectAllOrEmpty<{ account_id: string; shop_id: string }>("account_shops", "account_id, shop_id", "account_id"),
      selectAll<{ shop_id: string; created_at: string }>("shop_visits", "shop_id, created_at").catch((error) => {
        if (isMissingRelation(error)) return null;
        throw error;
      }),
      selectAll<{
        id: string;
        shop_id: string;
        name: string;
        email: string | null;
        total_price: number | null;
        financial_status: string;
        created_at: string;
      }>("orders", "id, shop_id, name, email, total_price, financial_status, created_at"),
      selectAllOrEmpty<{
        shop_id: string;
        order_id: string | null;
        amount_gross: number;
        amount_fee: number;
        amount_net: number;
        status: string;
        created_at: string;
      }>("shop_balance_entries", "shop_id, order_id, amount_gross, amount_fee, amount_net, status, created_at"),
      countRows("products"),
      countRows("products", { column: "status", eq: "active" }),
      countRows("customers"),
    ]);

  const shops = normalizeShopRows(shopsRaw) as ShopRow[];
  const shopById = new Map(shops.map((shop) => [shop.id, shop]));
  const visitsUnavailable = visitRows === null;
  const visits = visitRows ?? [];

  const visitsByShop = new Map<string, number>();
  const visitTrendMap = new Map<string, number>();
  const salesTrendMap = new Map<string, { sales: number; earnings: number }>();
  for (let i = 0; i < 14; i += 1) {
    const day = new Date(trendStart.getTime() + i * 24 * 60 * 60 * 1000);
    const key = day.toISOString().slice(0, 10);
    visitTrendMap.set(key, 0);
    salesTrendMap.set(key, { sales: 0, earnings: 0 });
  }
  for (const visit of visits) {
    visitsByShop.set(visit.shop_id, (visitsByShop.get(visit.shop_id) ?? 0) + 1);
    const key = visit.created_at.slice(0, 10);
    if (visitTrendMap.has(key)) visitTrendMap.set(key, (visitTrendMap.get(key) ?? 0) + 1);
  }

  const ledgerOrderIds = new Set<string>();
  let pendingPayouts = 0;
  let availablePayouts = 0;
  let earningsTotal = 0;
  let earningsToday = 0;
  let earningsWeek = 0;
  let earningsMonth = 0;
  let merchantTotal = 0;
  let recordedGross = 0;
  let bachsFees = 0;
  const ordersByShop = new Map<string, { orders: number; sales: number; earnings: number }>();

  for (const entry of ledgerRows) {
    if (entry.status === "reversed") continue;
    const fee = entry.amount_fee ?? 0;
    const net = entry.amount_net ?? 0;
    const parts = keptAfterBachs(entry.amount_gross ?? 0, fee);
    earningsTotal += parts.yangaa;
    bachsFees += parts.bachs;
    merchantTotal += net;
    recordedGross += entry.amount_gross ?? 0;
    if (entry.status === "pending") pendingPayouts += net;
    if (entry.status === "available") availablePayouts += net;
    if (inWindow(entry.created_at, today)) earningsToday += parts.yangaa;
    if (inWindow(entry.created_at, week)) earningsWeek += parts.yangaa;
    if (inWindow(entry.created_at, month)) earningsMonth += parts.yangaa;
    if (entry.order_id) ledgerOrderIds.add(entry.order_id);
    const current = ordersByShop.get(entry.shop_id) ?? { orders: 0, sales: 0, earnings: 0 };
    current.earnings += parts.yangaa;
    ordersByShop.set(entry.shop_id, current);
    const key = entry.created_at.slice(0, 10);
    const trend = salesTrendMap.get(key);
    if (trend) trend.earnings += parts.yangaa;
  }

  let paidOrders = 0;
  let pendingOrders = 0;
  let sales = 0;
  let salesToday = 0;
  let salesWeek = 0;
  let salesMonth = 0;
  let paidOrdersWithoutLedger = 0;

  for (const order of orderRows) {
    const current = ordersByShop.get(order.shop_id) ?? { orders: 0, sales: 0, earnings: 0 };
    current.orders += 1;
    if (order.financial_status === "pending") pendingOrders += 1;
    if (order.financial_status === "paid") {
      const total = order.total_price ?? 0;
      current.sales += total;
      paidOrders += 1;
      sales += total;
      if (!ledgerOrderIds.has(order.id)) {
        paidOrdersWithoutLedger += 1;
        const estimated = Math.round(total * YANGAA_FEE_RATE);
        const parts = keptAfterBachs(total, estimated);
        earningsTotal += parts.yangaa;
        bachsFees += parts.bachs;
        current.earnings += parts.yangaa;
        if (inWindow(order.created_at, today)) earningsToday += parts.yangaa;
        if (inWindow(order.created_at, week)) earningsWeek += parts.yangaa;
        if (inWindow(order.created_at, month)) earningsMonth += parts.yangaa;
        const earnKey = order.created_at.slice(0, 10);
        const earnTrend = salesTrendMap.get(earnKey);
        if (earnTrend) earnTrend.earnings += parts.yangaa;
      }
      if (inWindow(order.created_at, today)) salesToday += total;
      if (inWindow(order.created_at, week)) salesWeek += total;
      if (inWindow(order.created_at, month)) salesMonth += total;
      const key = order.created_at.slice(0, 10);
      const trend = salesTrendMap.get(key);
      if (trend) trend.sales += total;
    }
    ordersByShop.set(order.shop_id, current);
  }

  const planCounts = new Map<string, number>();
  for (const shop of shops) {
    const plan = shop.plan || "trial";
    planCounts.set(plan, (planCounts.get(plan) ?? 0) + 1);
  }

  const ranked = shops.map((shop) => storeCard(shop, visitsByShop, ordersByShop, host));
  const directory = [...shops]
    .sort((a, b) => (ordersByShop.get(b.id)?.sales ?? 0) - (ordersByShop.get(a.id)?.sales ?? 0) || a.name.localeCompare(b.name))
    .map((shop) => ({
      ...storeCard(shop, visitsByShop, ordersByShop, host),
      email: shop.email,
      city: shop.city,
      createdAt: shop.created_at,
      createdLabel: dayStamp(shop.created_at),
    }));

  const shopsPerAccount = new Map<string, number>();
  for (const link of links) {
    shopsPerAccount.set(link.account_id, (shopsPerAccount.get(link.account_id) ?? 0) + 1);
  }

  const allMerchants = [...accounts]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((account) => ({
      id: account.id,
      name: [account.first_name, account.last_name].filter(Boolean).join(" ") || account.email,
      email: account.email,
      stores: shopsPerAccount.get(account.id) ?? 0,
      createdAt: account.created_at,
      joinedLabel: dayStamp(account.created_at),
    }));
  const merchants = allMerchants.slice(0, 20);

  const allOrders = [...orderRows]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((order) => ({
      id: order.id,
      shopId: order.shop_id,
      name: order.name,
      shopName: shopById.get(order.shop_id)?.name || "Store",
      email: order.email,
      status: order.financial_status,
      totalLabel: money(order.total_price ?? 0),
      createdAt: order.created_at,
      createdLabel: dayStamp(order.created_at),
    }));
  const recentOrders = allOrders.slice(0, 15);

  const dayLabel = (day: string) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString("en-NG", { month: "short", day: "numeric" });

  return {
    generatedAt: now.toISOString(),
    stores: {
      total: shops.length,
      today: shops.filter((shop) => inWindow(shop.created_at, today)).length,
      week: shops.filter((shop) => inWindow(shop.created_at, week)).length,
      month: shops.filter((shop) => inWindow(shop.created_at, month)).length,
    },
    users: {
      total: accounts.length,
      today: accounts.filter((account) => inWindow(account.created_at, today)).length,
      week: accounts.filter((account) => inWindow(account.created_at, week)).length,
    },
    visits: {
      total: visits.length,
      today: visits.filter((visit) => inWindow(visit.created_at, today)).length,
      week: visits.filter((visit) => inWindow(visit.created_at, week)).length,
      unavailable: visitsUnavailable,
    },
    orders: {
      total: orderRows.length,
      paid: paidOrders,
      pending: pendingOrders,
      sales,
      salesLabel: money(sales),
      salesToday,
      salesTodayLabel: money(salesToday),
      salesWeek,
      salesWeekLabel: money(salesWeek),
      salesMonth,
      salesMonthLabel: money(salesMonth),
    },
    earnings: {
      total: earningsTotal,
      totalLabel: money(earningsTotal),
      today: earningsToday,
      todayLabel: money(earningsToday),
      week: earningsWeek,
      weekLabel: money(earningsWeek),
      month: earningsMonth,
      monthLabel: money(earningsMonth),
      merchantShare: merchantTotal,
      merchantShareLabel: money(merchantTotal),
      pendingPayouts,
      pendingPayoutsLabel: money(pendingPayouts),
      availablePayouts,
      availablePayoutsLabel: money(availablePayouts),
      recordedGross,
      recordedGrossLabel: money(recordedGross),
      paidOrdersWithoutLedger,
      bachsFees,
      bachsFeesLabel: money(bachsFees),
    },
    products: { total: productCount, active: activeProductCount },
    customers: { total: customerCount },
    plans: [...planCounts.entries()]
      .map(([plan, count]) => ({ plan, count }))
      .sort((a, b) => b.count - a.count),
    bestByVisits: [...ranked].sort((a, b) => b.visits - a.visits || b.sales - a.sales).slice(0, 8),
    bestBySales: [...ranked].sort((a, b) => b.sales - a.sales || b.visits - a.visits).slice(0, 8),
    bestByEarnings: [...ranked].sort((a, b) => b.earnings - a.earnings || b.sales - a.sales).slice(0, 8),
    storesDirectory: directory,
    recentStores: [...directory].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10),
    merchants,
    allMerchants,
    recentOrders,
    allOrders,
    visitTrend: [...visitTrendMap.entries()].map(([day, count]) => ({ day, label: dayLabel(day), count })),
    salesTrend: [...salesTrendMap.entries()].map(([day, row]) => ({
      day,
      label: dayLabel(day),
      sales: row.sales,
      salesLabel: money(row.sales),
      earnings: row.earnings,
    })),
  };
}

export type PlatformStoreDetail = {
  id: string;
  name: string;
  domain: string;
  href: string;
  email: string;
  plan: string;
  city: string | null;
  createdAt: string;
  createdLabel: string;
  visits: number;
  orders: number;
  paidOrders: number;
  sales: number;
  salesLabel: string;
  earnings: number;
  earningsLabel: string;
  merchantShare: number;
  merchantShareLabel: string;
  products: Array<{ id: string; title: string; handle: string; status: string }>;
  orderRows: Array<{ id: string; name: string; email: string | null; status: string; totalLabel: string; createdAt: string; createdLabel: string }>;
};

export async function loadPlatformStore(id: string, host?: string | null): Promise<PlatformStoreDetail | null> {
  await connection();
  const db = supabaseAdmin();
  const domainCol = await shopDomainColumn();
  const shopSelect =
    domainCol === "myshopify_domain"
      ? "id, name, myshopify_domain, primary_domain, email, plan, city, created_at"
      : "id, name, shop_domain, primary_domain, email, plan, city, created_at";
  const { data: shopRaw, error } = await db.from("shops").select(shopSelect).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!shopRaw) return null;
  const shop = normalizeShopRows([shopRaw as Record<string, unknown>])[0] as ShopRow;

  const [productRows, orderRows, visitCount, ledgerRows] = await Promise.all([
    db.from("products").select("id, title, handle, status").eq("shop_id", id).order("created_at", { ascending: false }),
    db
      .from("orders")
      .select("id, name, email, total_price, financial_status, created_at")
      .eq("shop_id", id)
      .order("created_at", { ascending: false }),
    db.from("shop_visits").select("id", { count: "exact", head: true }).eq("shop_id", id),
    db
      .from("shop_balance_entries")
      .select("order_id, amount_gross, amount_fee, amount_net, status")
      .eq("shop_id", id),
  ]);
  if (productRows.error) throw productRows.error;
  if (orderRows.error) throw orderRows.error;
  if (visitCount.error && !isMissingRelation(visitCount.error)) throw visitCount.error;
  if (ledgerRows.error && !isMissingRelation(ledgerRows.error) && !/does not exist|schema cache/i.test(ledgerRows.error.message || "")) {
    throw ledgerRows.error;
  }

  const orders = orderRows.data ?? [];
  let sales = 0;
  let paidOrders = 0;
  for (const order of orders) {
    if (order.financial_status === "paid") {
      paidOrders += 1;
      sales += order.total_price ?? 0;
    }
  }

  let earnings = 0;
  let merchantShare = 0;
  const ledgerOrders = new Set<string>();
  for (const entry of ledgerRows.data ?? []) {
    if (entry.status === "reversed") continue;
    const parts = keptAfterBachs(Number(entry.amount_gross) || 0, Number(entry.amount_fee) || 0);
    earnings += parts.yangaa;
    merchantShare += entry.amount_net ?? 0;
    if (entry.order_id) ledgerOrders.add(String(entry.order_id));
  }
  for (const order of orders) {
    if (order.financial_status !== "paid" || ledgerOrders.has(order.id)) continue;
    const total = Number(order.total_price) || 0;
    earnings += keptAfterBachs(total, Math.round(total * YANGAA_FEE_RATE)).yangaa;
  }

  return {
    id: shop.id,
    name: shop.name,
    domain: shop.shop_domain,
    href: storefrontPath(shop, "", host),
    email: shop.email,
    plan: shop.plan || "trial",
    city: shop.city,
    createdAt: shop.created_at,
    createdLabel: dayStamp(shop.created_at),
    visits: visitCount.count ?? 0,
    orders: orders.length,
    paidOrders,
    sales,
    salesLabel: money(sales),
    earnings,
    earningsLabel: money(earnings),
    merchantShare,
    merchantShareLabel: money(merchantShare),
    products: (productRows.data ?? []).map((product) => ({
      id: product.id,
      title: product.title,
      handle: product.handle,
      status: product.status,
    })),
    orderRows: orders.map((order) => ({
      id: order.id,
      name: order.name,
      email: order.email,
      status: order.financial_status,
      totalLabel: money(order.total_price ?? 0),
      createdAt: order.created_at,
      createdLabel: dayStamp(order.created_at),
    })),
  };
}
