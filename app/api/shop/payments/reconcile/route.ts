import { requireAdmin, shopError } from "@/lib/shop/guard";
import { reconcileShopBachsOrders } from "@/lib/shop/bachs-fulfill";
import { getShop } from "@/lib/shop/shop";

/** Retrieve pending Bachs checkouts. Webhooks remain the source of truth. */
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const result = await reconcileShopBachsOrders(shop.id);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
