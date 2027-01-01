import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { readShopNgnBalance } from "@/lib/shop/bachs-accounts";
import { platformFeePercent } from "@/lib/shop/platform-fee";

const balanceCache = new Map<string, { at: number; pending: number; available: number }>();
const BALANCE_CACHE_MS = 20_000;

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const cached = balanceCache.get(shop.id);
    if (cached && Date.now() - cached.at < BALANCE_CACHE_MS) {
      return Response.json({
        balance: { pending: cached.pending, available: cached.available, unavailable: false, source: "bachs" },
        platform_fee_percent: platformFeePercent(),
        copy: {
          pending: "Money Bachs still has as pending for this store.",
          available: "What Bachs can pay out now. This is the wallet, not the total of sales.",
        },
      });
    }
    const live = await readShopNgnBalance(shop.id).catch(() => null);
    if (live) balanceCache.set(shop.id, { at: Date.now(), pending: live.pending, available: live.available });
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
