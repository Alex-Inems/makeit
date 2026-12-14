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
        pending:
          "Pending for 24 hours in case of payment issues. Then it moves to available.",
        available: "Ready — settled to your payout account on the usual schedule.",
      },
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
