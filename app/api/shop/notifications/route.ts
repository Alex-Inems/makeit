import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { markInboxRead, shopInbox } from "@/lib/shop/notify";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    return Response.json(await shopInbox(shop.id));
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as { id?: string; all?: boolean };
    return Response.json(await markInboxRead(shop.id, body.all ? undefined : body.id));
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
