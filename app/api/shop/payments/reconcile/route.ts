import { requireAdmin, shopError } from "@/lib/shop/guard";
import { reconcileShopPaystackOrders } from "@/lib/shop/paystack-fulfill";
import { getShop } from "@/lib/shop/shop";

/** Sync pending Paystack orders from Paystack verify API (webhook backup). */
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const result = await reconcileShopPaystackOrders(shop.id);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
