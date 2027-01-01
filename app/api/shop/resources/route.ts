import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { resourceMap, type ResourceKey } from "@/lib/shop/resources";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { saleBreakdown } from "@/lib/shop/payment-breakdown";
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
      const ids = rows.map((row) => String((row as { id?: string }).id || "")).filter(Boolean);
      const [ledgerRes, txRes] = await Promise.all([
        ids.length
          ? db.from("shop_balance_entries").select("order_id, amount_fee, amount_net, payout_status, status").in("order_id", ids)
          : Promise.resolve({ data: [] }),
        ids.length
          ? db.from("transactions").select("order_id, amount, status").in("order_id", ids)
          : Promise.resolve({ data: [] }),
      ]);
      const ledgerByOrder = new Map((ledgerRes.data ?? []).map((entry) => [String(entry.order_id), entry]));
      const paidByOrder = new Map(
        (txRes.data ?? [])
          .filter((entry) => entry.status === "success")
          .map((entry) => [String(entry.order_id), Number(entry.amount) || 0]),
      );
      rows = rows.map((row) => {
        const order = row as {
          id?: string;
          total_price?: number | null;
          bachs_charge_id?: string | null;
          order_line_items?: Array<{ title?: string | null; quantity?: number | null; price?: number | null; product_id?: string | null; variant_id?: string | null }>;
        };
        const lines = Array.isArray(order.order_line_items) ? order.order_line_items : [];
        const money = orderProfit(Number(order.total_price || 0), lines, lookup);
        const ledger = ledgerByOrder.get(String(order.id || ""));
        const payment = saleBreakdown({
          priceKobo: Number(order.total_price || 0),
          ledgerFee: ledger?.amount_fee,
          ledgerNet: ledger ? ledger.amount_net : null,
          payoutStatus: order.bachs_charge_id ? ledger?.payout_status : null,
          customerPaidKobo: paidByOrder.get(String(order.id || "")) ?? null,
        });
        const product = lines.map((line) => String(line.title || "")).filter(Boolean).join(", ");
        return {
          ...(row as Record<string, unknown>),
          profit: money.profit,
          yangaa_fee: payment.recorded ? payment.yangaa : money.fee,
          supplier_cost: money.cost,
          product_title: product,
          customer_paid: payment.customerPaid,
          processing_fee: payment.processing,
          store_share: payment.share,
          bank_fee: payment.bankFee,
          bank_amount: payment.bank,
          payout_paid: payment.paidOut,
          payment_recorded: payment.recorded,
        };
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
    if (type === "articles") {
      if (row.summary_html) row.summary_html = cleanHtml(String(row.summary_html));
      if (row.body_html) row.body_html = cleanHtml(String(row.body_html));
      if (!row.blog_id) {
        const { data: blog } = await supabaseAdmin().from("blogs").select("id").eq("shop_id", shop.id).limit(1).maybeSingle();
        row.blog_id = blog?.id;
        row.published_at = row.published_at || new Date().toISOString();
      }
    }
    if (type === "pages" && !row.published_at) row.published_at = new Date().toISOString();
    const { data, error } = await supabaseAdmin().from(spec.table).insert(row).select("*").single();
    if (error) return shopError(error);
    return Response.json({ row: data }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

const ARTICLE_FIELDS = ["title", "handle", "author", "summary_html", "body_html", "image_src", "published_at"] as const;

function cleanHtml(value: string) {
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = await request.json();
    if (body.type !== "articles" || !body.id) return Response.json({ error: "Unknown resource" }, { status: 400 });
    const shop = await getShop();
    const incoming = (body.row ?? {}) as Record<string, unknown>;
    const row: Record<string, unknown> = {};
    for (const key of ARTICLE_FIELDS) {
      if (incoming[key] !== undefined) row[key] = incoming[key];
    }
    if (typeof row.summary_html === "string") row.summary_html = cleanHtml(row.summary_html);
    if (typeof row.body_html === "string") row.body_html = cleanHtml(row.body_html);
    if (typeof row.title === "string" && !row.handle) {
      row.handle = row.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    }
    const { data, error } = await supabaseAdmin().from("articles").update(row).eq("id", body.id).eq("shop_id", shop.id).select("*").single();
    if (error) return shopError(error);
    return Response.json({ row: data });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const url = new URL(request.url);
    const type = url.searchParams.get("type");
    const id = url.searchParams.get("id");
    if (type !== "articles" || !id) return Response.json({ error: "Unknown resource" }, { status: 400 });
    const shop = await getShop();
    const { data, error } = await supabaseAdmin().from("articles").delete().eq("id", id).eq("shop_id", shop.id).select("id");
    if (error) return shopError(error);
    if (!data?.length) return Response.json({ error: "Could not delete the post" }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
