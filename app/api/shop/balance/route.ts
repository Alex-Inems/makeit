import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShopBalanceSummary } from "@/lib/shop/balance";
import { getShop } from "@/lib/shop/shop";
import { platformFeePercent } from "@/lib/shop/platform-fee";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const balance = await getShopBalanceSummary(shop.id);
    return Response.json({
      balance,
      platform_fee_percent: platformFeePercent(),
      copy: {
        pending: "Paid sales waiting for the seller share to land.",
        available: "Share received. Instant payouts send available naira to your bank, minus the ₦50 payout fee.",
      },
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
