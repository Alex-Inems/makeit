import { campaignMailStats } from "@/backend/mail/events";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const shop = await getShop();
    const stats = await campaignMailStats(shop.id, id);
    if (!stats) return Response.json({ error: "Campaign not found" }, { status: 404 });
    return Response.json(stats);
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
