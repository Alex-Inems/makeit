import { shopMailStats } from "@/backend/mail/events";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    return Response.json(await shopMailStats(shop.id));
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
