/**
 * Shared order-card shape. No database access.
 * backend/shop/account-orders.ts loads the rows. This file turns them into what the account page renders.
 * Dates stay unformatted so the browser can use the shopper's locale.
 */
export type OrderLineRecord = {
  id: string;
  order_id: string;
  product_id?: string | null;
  title: string;
  quantity: number;
  price: number;
};

export type OrderProductRecord = {
  id: string;
  body_html?: string | null;
};

export type OrderMediaRecord = {
  product_id: string;
  src?: string | null;
  position?: number | null;
};

export type OrderLineView = {
  id: string;
  title: string;
  quantity: number;
  price: number;
  image: string | null;
  description: string | null;
};

const DESCRIPTION_LIMIT = 160;

export function productPlainText(value: string | null | undefined) {
  if (!value) return null;
  const text = value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  return text.length > DESCRIPTION_LIMIT ? `${text.slice(0, DESCRIPTION_LIMIT - 3).trim()}…` : text;
}

export function orderStatusLabel(status: string) {
  const words = status.replaceAll("_", " ").trim();
  if (!words) return "Pending";
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function orderStatusClass(status: string) {
  if (/paid|fulfilled/i.test(status) && !/unpaid|partially/i.test(status)) return "is-good";
  if (/refund|void|fail|cancel/i.test(status)) return "is-bad";
  return "is-wait";
}

export function formatOrderDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function attachOrderLines<T extends { id: string }>(
  orders: T[],
  lines: OrderLineRecord[],
  products: OrderProductRecord[],
  media: OrderMediaRecord[],
) {
  const descriptions = new Map(products.map((product) => [product.id, productPlainText(product.body_html)]));
  const images = new Map<string, string>();
  const orderedMedia = [...media].sort((left, right) => (left.position ?? 0) - (right.position ?? 0));
  for (const item of orderedMedia) {
    if (item.src && !images.has(item.product_id)) images.set(item.product_id, item.src);
  }
  const byOrder = new Map<string, OrderLineView[]>();
  for (const line of lines) {
    const group = byOrder.get(line.order_id) ?? [];
    group.push({
      id: line.id,
      title: line.title,
      quantity: line.quantity,
      price: line.price,
      image: line.product_id ? images.get(line.product_id) ?? null : null,
      description: line.product_id ? descriptions.get(line.product_id) ?? null : null,
    });
    byOrder.set(line.order_id, group);
  }
  return orders.map((order) => ({ ...order, lines: byOrder.get(order.id) ?? [] }));
}
