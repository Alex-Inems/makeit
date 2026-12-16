import { cookies } from "next/headers";
import { publicShopError } from "@/lib/shop/guard";
import { signedDigitalDownload } from "@/lib/shop/digital";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { peekStorefrontShop } from "@/lib/shop/shop";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; productId: string }> }) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const { id, productId } = await params;
    const email = (await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value || "";
    if (!email) return Response.json({ error: "Sign in to download." }, { status: 401 });

    const signed = await signedDigitalDownload({
      orderId: id,
      productId,
      shopId: shop.id,
      email,
    });

    // Redirect to short-lived signed URL so the browser downloads the private file.
    return Response.redirect(signed.url, 302);
  } catch (error) {
    return publicShopError(error as { message?: string }, "Could not download this file.");
  }
}
