import { supabaseAdmin } from "@/lib/supabase/admin";
import sharp from "sharp";

export const MAX_PAGE_ASSET_BYTES = Math.floor(1.5 * 1024 * 1024);
export const MAX_HOME_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_BYTES = 8 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export function mediaExt(type: string, name = "") {
  if (TYPES[type]) return TYPES[type];
  const fromName = name.split(".").pop()?.toLowerCase();
  if (fromName && ["jpg", "jpeg", "png", "webp", "gif"].includes(fromName)) {
    return fromName === "jpeg" ? "jpg" : fromName;
  }
  return "";
}

async function putBytes(shopId: string, folder: string, name: string, bytes: Buffer, type: string) {
  const db = supabaseAdmin();
  const path = `${shopId}/${folder}/${name}`;
  try {
    await db.storage.createBucket("storefront", { public: true });
  } catch {
    /* bucket may already exist */
  }
  const { error } = await db.storage.from("storefront").upload(path, bytes, { contentType: type, upsert: false });
  if (error) throw new Error(error.message);
  return db.storage.from("storefront").getPublicUrl(path).data.publicUrl;
}

async function putPublic(shopId: string, folder: string, file: File, ext: string, type: string) {
  const bytes = Buffer.from(await file.arrayBuffer());
  return putBytes(shopId, folder, `${crypto.randomUUID()}.${ext}`, bytes, type);
}

export async function uploadShopImage(shopId: string, file: File) {
  if (!file.size) throw new Error("Choose an image.");
  if (file.size > MAX_BYTES) throw new Error("Images must be 8MB or smaller.");
  const type = file.type || "image/jpeg";
  const ext = mediaExt(type, file.name);
  if (!ext) throw new Error("Use a JPG, PNG, WEBP, or GIF image.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const id = crypto.randomUUID();
  const src = await putBytes(shopId, "products", `${id}.${ext}`, bytes, type);
  try {
    const grid = await sharp(bytes).rotate().resize({ width: 600, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
    await putBytes(shopId, "products", `${id}.grid.webp`, grid, "image/webp");
  } catch {
    /* The card falls back to the original when the grid file is missing. */
  }
  return src;
}

export async function uploadBrandImage(shopId: string, file: File, kind: "logo" | "banner") {
  if (!file.size) throw new Error("Choose an image.");
  if (file.size > MAX_BYTES) throw new Error("Images must be 8MB or smaller.");
  const type = file.type || "image/jpeg";
  const ext = mediaExt(type, file.name);
  if (!ext) throw new Error("Use a JPG, PNG, WEBP, or GIF image.");
  return putPublic(shopId, kind, file, ext, type);
}

export async function uploadProductVideo(shopId: string, file: File) {
  if (!file.size) throw new Error("Choose a video.");
  if (file.size > MAX_HOME_VIDEO_BYTES) throw new Error("Videos must be 50MB or smaller.");
  const type = file.type || "video/mp4";
  const ext = VIDEO_TYPES[type] || (file.name.toLowerCase().endsWith(".webm") ? "webm" : file.name.toLowerCase().endsWith(".mp4") ? "mp4" : "");
  if (!ext) throw new Error("Use an MP4 or WEBM video.");
  return putPublic(shopId, "products", file, ext, VIDEO_TYPES[type] ? type : ext === "webm" ? "video/webm" : "video/mp4");
}

export async function uploadHomeVideo(shopId: string, file: File) {
  if (!file.size) throw new Error("Choose a video.");
  if (file.size > MAX_HOME_VIDEO_BYTES) throw new Error("Videos must be 50MB or smaller.");
  const type = file.type || "video/mp4";
  const ext = VIDEO_TYPES[type] || (file.name.split(".").pop()?.toLowerCase() === "webm" ? "webm" : file.name.split(".").pop()?.toLowerCase() === "mp4" ? "mp4" : "");
  if (!ext) throw new Error("Use an MP4 or WEBM video, or paste a YouTube / Vimeo link.");
  return putPublic(shopId, "home", file, ext, type);
}

export async function uploadHomePoster(shopId: string, file: File) {
  if (!file.size) throw new Error("Choose a preview image.");
  if (file.size > MAX_PAGE_ASSET_BYTES) throw new Error("Preview images must be under 1.5MB.");
  const type = file.type || "image/jpeg";
  const ext = mediaExt(type, file.name) || "jpg";
  if (!["jpg", "jpeg", "png", "webp"].includes(ext)) throw new Error("Use a JPG, PNG, or WEBP preview.");
  return putPublic(shopId, "home", file, ext === "jpeg" ? "jpg" : ext, type);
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
