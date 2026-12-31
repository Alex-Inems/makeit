import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { readShopNgnBalance } from "@/lib/shop/bachs-accounts";
import { platformFeePercent } from "@/lib/shop/platform-fee";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const live = await readShopNgnBalance(shop.id).catch(() => null);
    return Response.json({
      balance: {
        pending: live?.pending ?? 0,
        available: live?.available ?? 0,
        unavailable: !live,
        source: "bachs",
      },
      platform_fee_percent: platformFeePercent(),
      copy: {
        pending: "Money Bachs still has as pending for this store.",
        available: "What Bachs can pay out now. This is the wallet, not the total of sales.",
      },
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
