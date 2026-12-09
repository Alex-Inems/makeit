import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { MAX_PAGE_ASSET_BYTES, safeImageUrl, uploadHomeVideo } from "@/lib/shop/upload";

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const type = request.headers.get("content-type") || "";
    if (type.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return Response.json({ error: "Choose a video." }, { status: 400 });
      if (file.size > MAX_PAGE_ASSET_BYTES) {
        return Response.json({ error: "Homepage video must be under 1.5MB. Use a short clip or a YouTube / Vimeo link." }, { status: 400 });
      }
      const url = await uploadHomeVideo(shop.id, file);
      return Response.json({ url }, { status: 201 });
    }
    const body = (await request.json()) as { url?: string };
    const url = safeImageUrl(String(body.url || ""));
    if (!url) return Response.json({ error: "Enter a video URL." }, { status: 400 });
    return Response.json({ url });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
