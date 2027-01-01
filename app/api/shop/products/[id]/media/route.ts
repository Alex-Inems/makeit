import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { safeImageUrl, uploadProductVideo, uploadShopImage } from "@/lib/shop/upload";

async function ownedProduct(productId: string) {
  const shop = await getShop();
  const db = supabaseAdmin();
  const { data, error } = await db.from("products").select("id").eq("id", productId).eq("shop_id", shop.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { shop, db };
}

async function nextPosition(productId: string) {
  const { data } = await supabaseAdmin()
    .from("product_media")
    .select("position")
    .eq("product_id", productId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.position ?? 0) + 1;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const owned = await ownedProduct(id);
    if (!owned) return Response.json({ error: "Not found" }, { status: 404 });
    const type = request.headers.get("content-type") || "";
    let src = "";
    let alt = "";
    let mediaType = "image";
    if (type.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      alt = String(form.get("alt") || "");
      if (!(file instanceof File)) return Response.json({ error: "Choose a photo or video." }, { status: 400 });
      const video = file.type.startsWith("video/") || /\.(mp4|webm)$/i.test(file.name);
      mediaType = video ? "video" : "image";
      src = video ? await uploadProductVideo(owned.shop.id, file) : await uploadShopImage(owned.shop.id, file);
    } else {
      const body = await request.json();
      src = safeImageUrl(String(body.url || body.src || ""));
      alt = String(body.alt || "");
      if (!src) return Response.json({ error: "Enter a photo or video URL." }, { status: 400 });
      mediaType = body.media_type === "video" || /\.(mp4|webm)(\?|#|$)/i.test(src) ? "video" : "image";
    }
    const position = await nextPosition(id);
    const { data, error } = await owned.db
      .from("product_media")
      .insert({ product_id: id, src, alt: alt || null, position, media_type: mediaType })
      .select("*")
      .single();
    if (error) return shopError(error);
    const bust = data?.src ? `${data.src}${String(data.src).includes("?") ? "&" : "?"}v=${Date.now()}` : data?.src;
    return Response.json({ media: { ...data, src: bust } }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const owned = await ownedProduct(id);
    if (!owned) return Response.json({ error: "Not found" }, { status: 404 });
    const body = await request.json();
    const mediaId = String(body.id || body.media_id || "");
    if (!mediaId) return Response.json({ error: "Missing image" }, { status: 400 });
    const { error } = await owned.db.from("product_media").delete().eq("id", mediaId).eq("product_id", id);
    if (error) return shopError(error);
    const { count } = await owned.db
      .from("product_media")
      .select("id", { count: "exact", head: true })
      .eq("product_id", id)
      .not("src", "is", null);
    if (!(count ?? 0)) {
      await owned.db.from("products").update({ status: "draft", published_at: null, updated_at: new Date().toISOString() }).eq("id", id);
    }
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
