import { requireAdmin, shopError } from "@/lib/shop/guard";
import { listPaystackBanks } from "@/lib/shop/paystack-subaccount";
import { marketplacePaystackReady, platformFeePercent } from "@/lib/shop/platform-fee";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    if (!marketplacePaystackReady()) {
      return Response.json({
        banks: [],
        marketplace_ready: false,
        platform_fee_percent: platformFeePercent(),
        error: "Add platform Paystack keys to enable store payouts.",
      });
    }
    const banks = await listPaystackBanks();
    return Response.json({
      banks,
      marketplace_ready: true,
      platform_fee_percent: platformFeePercent(),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
