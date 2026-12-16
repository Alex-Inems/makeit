import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/shop/money";
import type { Shop } from "@/lib/shop/shop";

export type InboxItem = {
  id: string;
  name: string;
  title: string;
  body: string;
  to: string;
  created_at: string;
  read: boolean;
  order_id?: string | null;
};

type NotifyInput = {
  shopId: string;
  name: string;
  to: string;
  title: string;
  body: string;
  orderId?: string | null;
};

function isPlaceholderEmail(email: string) {
  return /@orders\./i.test(email);
}

async function sendEmail(to: string, title: string, body: string) {
  if (!to || isPlaceholderEmail(to)) return;
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return;
  const from = process.env.RESEND_FROM?.trim() || "MAKEIT <onboarding@resend.dev>";
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: title, text: body }),
  }).catch(() => undefined);
}

export async function dispatchNotification(input: NotifyInput) {
  const db = supabaseAdmin();
  const { data: template } = await db
    .from("notifications")
    .select("enabled, title")
    .eq("shop_id", input.shopId)
    .eq("name", input.name)
    .maybeSingle();
  if (template && template.enabled === false) return { skipped: true as const };

  const event: InboxItem = {
    id: crypto.randomUUID(),
    name: input.name,
    title: input.title || template?.title || input.name,
    body: input.body,
    to: input.to,
    created_at: new Date().toISOString(),
    read: false,
    order_id: input.orderId ?? null,
  };

  const { data: settings } = await db.from("shop_settings").select("notifications").eq("shop_id", input.shopId).maybeSingle();
  const current = (settings?.notifications && typeof settings.notifications === "object" ? settings.notifications : {}) as {
    inbox?: InboxItem[];
  };
  const inbox = [event, ...(Array.isArray(current.inbox) ? current.inbox : [])].slice(0, 80);
  await db.from("shop_settings").update({ notifications: { ...current, inbox } }).eq("shop_id", input.shopId);
  await sendEmail(event.to, event.title, event.body);
  return { ok: true as const, event };
}

export async function shopInbox(shopId: string) {
  const { data } = await supabaseAdmin().from("shop_settings").select("notifications").eq("shop_id", shopId).maybeSingle();
  const current = (data?.notifications && typeof data.notifications === "object" ? data.notifications : {}) as { inbox?: InboxItem[] };
  const inbox = Array.isArray(current.inbox) ? current.inbox : [];
  return { inbox, unread: inbox.filter((item) => !item.read).length };
}

export async function markInboxRead(shopId: string, id?: string) {
  const { data } = await supabaseAdmin().from("shop_settings").select("notifications").eq("shop_id", shopId).maybeSingle();
  const current = (data?.notifications && typeof data.notifications === "object" ? data.notifications : {}) as { inbox?: InboxItem[] };
  const inbox = (Array.isArray(current.inbox) ? current.inbox : []).map((item) => {
    if (!id || item.id === id) return { ...item, read: true };
    return item;
  });
  await supabaseAdmin().from("shop_settings").update({ notifications: { ...current, inbox } }).eq("shop_id", shopId);
  return { inbox, unread: inbox.filter((item) => !item.read).length };
}

export async function notifyOrderPlaced(
  shop: Shop,
  order: { id: string; name: string; email: string; phone?: string | null; total_price: number },
  opts?: { digitalOnly?: boolean },
) {
  const total = formatMoney(order.total_price, shop.currency);
  const merchantBody = opts?.digitalOnly
    ? `${order.name} for ${total} from ${order.email}${order.phone ? ` (${order.phone})` : ""}. Digital order — unlocks when paid.`
    : `${order.name} for ${total} from ${order.email}${order.phone ? ` (${order.phone})` : ""}. Open Orders to fulfill it.`;
  await dispatchNotification({
    shopId: shop.id,
    name: "merchant_new_order",
    to: shop.email,
    title: `New order ${order.name}`,
    body: merchantBody,
    orderId: order.id,
  });
  const buyerBody = opts?.digitalOnly
    ? `Thanks for ordering from ${shop.name}. ${order.name} totals ${total}. Your download unlocks as soon as payment is confirmed.`
    : `Thanks for ordering from ${shop.name}. ${order.name} totals ${total}. We will contact you to confirm delivery.`;
  await dispatchNotification({
    shopId: shop.id,
    name: "order_confirmation",
    to: order.email,
    title: `Order ${order.name} confirmed`,
    body: buyerBody,
    orderId: order.id,
  });
}

export async function notifyDigitalReady(
  shop: Shop,
  order: { id: string; name: string; email: string },
  downloadUrl: string,
) {
  await dispatchNotification({
    shopId: shop.id,
    name: "digital_ready",
    to: order.email,
    title: `Your downloads from ${shop.name}`,
    body: `Payment received for ${order.name}. Open this link to get your files (use the same email you checked out with):\n\n${downloadUrl}`,
    orderId: order.id,
  });
}

export async function notifyOrderShipped(
  shop: Shop,
  order: { id: string; name: string; email: string; tracking_number?: string | null },
) {
  const tracking = order.tracking_number ? ` Tracking: ${order.tracking_number}.` : "";
  await dispatchNotification({
    shopId: shop.id,
    name: "shipping_confirmation",
    to: order.email,
    title: `${order.name} is on the way`,
    body: `${shop.name} has packed ${order.name}.${tracking} We will follow up if delivery needs a reachable phone number.`,
    orderId: order.id,
  });
}
