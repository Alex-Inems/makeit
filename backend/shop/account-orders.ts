import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  attachOrderLines,
  type OrderLineRecord,
  type OrderMediaRecord,
  type OrderProductRecord,
} from "@/lib/storefront/orders";

type ShopDb = ReturnType<typeof supabaseAdmin>;

export type CustomerOrderRow = {
  id: string;
  name: string;
  total_price: number;
  financial_status: string;
  fulfillment_status?: string | null;
  created_at?: string | null;
};

/**
 * Server-only. Loads the products on a customer's orders.
 * Storefront components must not import this file. They render the result from the account API.
 */
export async function withOrderProducts(db: ShopDb, orders: CustomerOrderRow[]) {
  if (!orders.length) return [];
  const { data: lineRows } = await db
    .from("order_line_items")
    .select("id, order_id, product_id, title, quantity, price")
    .in(
      "order_id",
      orders.map((order) => order.id),
    );
  const lines = (lineRows ?? []) as OrderLineRecord[];
  const productIds = [...new Set(lines.map((line) => line.product_id).filter(Boolean))] as string[];
  if (!productIds.length) return attachOrderLines(orders, lines, [], []);
  const [{ data: products }, { data: media }] = await Promise.all([
    db.from("products").select("id, body_html").in("id", productIds),
    db.from("product_media").select("product_id, src, position").in("product_id", productIds),
  ]);
  return attachOrderLines(
    orders,
    lines,
    (products ?? []) as OrderProductRecord[],
    (media ?? []) as OrderMediaRecord[],
  );
}
