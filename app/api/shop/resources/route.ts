import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { resourceMap, type ResourceKey } from "@/lib/shop/resources";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { orderProfit } from "@/lib/shop/profit";
import { loadCostLookup } from "@/lib/shop/profit-lookup";

const WITH_CREATED = new Set([
  "products",
  "collections",
  "customers",
  "orders",
  "draft_orders",
  "checkouts",
  "discounts",
  "gift_cards",
  "pages",
  "articles",
  "files",
  "themes",
  "locations",
  "purchase_orders",
  "transfers",
  "marketing_campaigns",
  "automations",
  "webhooks",
  "customer_segments",
]);

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const type = new URL(request.url).searchParams.get("type") as ResourceKey | null;
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!type || !(type in resourceMap)) {
    return Response.json({ error: "Unknown resource" }, { status: 400 });
  }
  try {
    const shop = await getShop();
    const spec = resourceMap[type];
    const db = supabaseAdmin();
    let query = db.from(spec.table).select(spec.select);
    if (spec.table !== "apps") query = query.eq("shop_id", shop.id);
    if (WITH_CREATED.has(type)) query = query.order("created_at", { ascending: false });
    const { data, error } = await query.limit(200);
    if (error) {
      if (isMissingRelation(error)) {
        return Response.json({ error: "Commerce tables are missing. Run the MAKEIT SQL migrations in the editor.", rows: [] }, { status: 503 });
      }
      return shopError(error);
    }
    let rows: unknown[] = data ?? [];
    if (type === "orders") {
      const lookup = await loadCostLookup(shop.id);
      rows = rows.map((row) => {
        const order = row as {
          total_price?: number | null;
          order_line_items?: Array<{ quantity?: number | null; price?: number | null; product_id?: string | null; variant_id?: string | null }>;
        };
        const lines = Array.isArray(order.order_line_items) ? order.order_line_items : [];
        const money = orderProfit(Number(order.total_price || 0), lines, lookup);
        return { ...(row as Record<string, unknown>), profit: money.profit, yangaa_fee: money.fee, supplier_cost: money.cost };
      });
    }
    if (q) {
      const needle = q.toLowerCase();
      rows = rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
    }
    return Response.json({ rows });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = await request.json();
    const type = body.type as ResourceKey;
    if (!type || !(type in resourceMap)) return Response.json({ error: "Unknown resource" }, { status: 400 });
    const shop = await getShop();
    const spec = resourceMap[type];
    const row = { ...(body.row ?? {}) };
    if (spec.table !== "apps") row.shop_id = shop.id;
    if (!row.handle && row.title) {
      row.handle = String(row.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    }
    if (type === "articles" && !row.blog_id) {
      const { data: blog } = await supabaseAdmin().from("blogs").select("id").eq("shop_id", shop.id).limit(1).maybeSingle();
      row.blog_id = blog?.id;
      row.published_at = new Date().toISOString();
    }
    if (type === "pages" && !row.published_at) row.published_at = new Date().toISOString();
    const { data, error } = await supabaseAdmin().from(spec.table).insert(row).select("*").single();
    if (error) return shopError(error);
    return Response.json({ row: data }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
