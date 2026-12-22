import { publicShopError } from "@/lib/shop/guard";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { listStoreAds } from "@/lib/shop/store-ads";

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const ads = await listStoreAds(shop.id, request);
    return Response.json({ ads });
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}
