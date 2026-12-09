import { peekStorefrontShop } from "@/lib/shop/shop";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { parseHomeVideo } from "@/lib/storefront/video";

export const maxDuration = 60;

export async function GET(request: Request) {
  const shop = await peekStorefrontShop(request);
  if (!shop) return new Response("Not found", { status: 404 });
  const brand = await getStorefrontBrand(shop);
  const video = parseHomeVideo(brand.video_url);
  if (!video || video.kind !== "file") return new Response("Not found", { status: 404 });

  const range = request.headers.get("range");
  const upstream = await fetch(video.src, {
    headers: range ? { Range: range } : undefined,
    redirect: "follow",
  });
  if (!upstream.ok && upstream.status !== 206) {
    return new Response("Video unavailable", { status: 502 });
  }

  const headers = new Headers();
  headers.set("Content-Type", upstream.headers.get("content-type") || "video/mp4");
  headers.set("Content-Disposition", 'inline; filename="preview.mp4"');
  headers.set("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");
  headers.set("Cache-Control", "private, max-age=120");
  headers.set("X-Content-Type-Options", "nosniff");
  const length = upstream.headers.get("content-length");
  if (length) headers.set("Content-Length", length);
  const contentRange = upstream.headers.get("content-range");
  if (contentRange) headers.set("Content-Range", contentRange);
  return new Response(upstream.body, { status: upstream.status, headers });
}
