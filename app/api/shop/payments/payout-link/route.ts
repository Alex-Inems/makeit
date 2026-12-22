import { requireAdmin, shopError } from "@/lib/shop/guard";
import { createPayoutDestinationLink } from "@/lib/shop/bachs-accounts";
import { publicAppOrigin } from "@/lib/shop/bachs";
import { getShop } from "@/lib/shop/shop";

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const originHeader = request.headers.get("origin") || publicAppOrigin();
    const link = await createPayoutDestinationLink(shop, originHeader);
    if (link.error) return Response.json({ error: link.error }, { status: 400 });
    return Response.json({ url: link.url });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
