import { cookies } from "next/headers";
import { publicShopError } from "@/lib/shop/guard";
import { listPaidDigitalDownloads } from "@/lib/shop/digital";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { peekStorefrontShop } from "@/lib/shop/shop";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const { id } = await params;
    const email = (await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value || "";
    if (!email) return Response.json({ error: "Sign in to see downloads." }, { status: 401 });
    const result = await listPaidDigitalDownloads(id, shop.id, email);
    return Response.json(result);
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}