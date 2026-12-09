import { supabaseAdmin } from "@/lib/supabase/admin";

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function mediaExt(type: string, name = "") {
  if (TYPES[type]) return TYPES[type];
  const fromName = name.split(".").pop()?.toLowerCase();
  if (fromName && ["jpg", "jpeg", "png", "webp", "gif"].includes(fromName)) {
    return fromName === "jpeg" ? "jpg" : fromName;
  }
  return "";
}

export async function uploadShopImage(shopId: string, file: File) {
  if (!file.size) throw new Error("Choose an image.");
  if (file.size > MAX_BYTES) throw new Error("Images must be 8MB or smaller.");
  const type = file.type || "image/jpeg";
  const ext = mediaExt(type, file.name);
  if (!ext) throw new Error("Use a JPG, PNG, WEBP, or GIF image.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const db = supabaseAdmin();
  const path = `${shopId}/products/${crypto.randomUUID()}.${ext}`;
  try {
    await db.storage.createBucket("storefront", { public: true });
  } catch {
    /* bucket may already exist */
  }
  const { error } = await db.storage.from("storefront").upload(path, bytes, { contentType: type, upsert: false });
  if (error) throw new Error(error.message);
  return db.storage.from("storefront").getPublicUrl(path).data.publicUrl;
}

export function safeImageUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}
