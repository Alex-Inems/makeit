import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { MAX_HOME_VIDEO_BYTES, safeImageUrl, uploadHomePoster, uploadHomeVideo } from "@/lib/shop/upload";

export const maxDuration = 60;

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const type = request.headers.get("content-type") || "";
    if (type.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const poster = form.get("poster");
      if (!(file instanceof File)) return Response.json({ error: "Choose a video." }, { status: 400 });
      if (file.size > MAX_HOME_VIDEO_BYTES) {
        return Response.json({ error: "Videos must be 50MB or smaller." }, { status: 400 });
      }
      const url = await uploadHomeVideo(shop.id, file);
      let posterUrl = "";
      if (poster instanceof File && poster.size) {
        posterUrl = await uploadHomePoster(shop.id, poster);
      }
      return Response.json({ url, poster: posterUrl }, { status: 201 });
    }
    const body = (await request.json()) as { url?: string };
    const url = safeImageUrl(String(body.url || ""));
    if (!url) return Response.json({ error: "Enter a video URL." }, { status: 400 });
    return Response.json({ url, poster: "" });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
