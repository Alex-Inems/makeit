export type StoreMedia = {
  id?: string | null;
  src?: string | null;
  alt?: string | null;
  position?: number | null;
  media_type?: string | null;
};

export type InventoryLevel = { available?: number | null };
export type InventoryItem = { inventory_levels?: InventoryLevel | InventoryLevel[] | null };

export type StoreVariant = {
  id?: string;
  title?: string | null;
  price: number;
  compare_at_price?: number | null;
  option1?: string | null;
  option2?: string | null;
  option3?: string | null;
  image_id?: string | null;
  position?: number | null;
  inventory_items?: InventoryItem | InventoryItem[] | null;
};

export type StoreOption = {
  name: string;
  position?: number | null;
  product_option_values?: Array<{ value: string; position?: number | null }>;
};

export type StoreProduct = {
  id?: string;
  handle: string;
  title: string;
  body_html?: string | null;
  created_at?: string | null;
  vendor?: string | null;
  product_type?: string | null;
  tags?: string[] | null;
  is_digital?: boolean | null;
  digital_filename?: string | null;
  digital_content_type?: string | null;
  digital_size_bytes?: number | null;
  has_digital_file?: boolean | null;
  sales_count?: number | null;
  product_variants?: StoreVariant[] | null;
  product_media?: StoreMedia[] | null;
  product_options?: StoreOption[] | null;
};

export type StoreCollection = {
  id?: string;
  handle: string;
  title: string;
  image_src?: string | null;
  collection_products?: Array<{ products?: { handle?: string } | Array<{ handle?: string }> | null }>;
};

export function collectionHandles(collection: StoreCollection) {
  return (collection.collection_products ?? [])
    .map((row) => {
      const product = Array.isArray(row.products) ? row.products[0] : row.products;
      return product?.handle;
    })
    .filter((handle): handle is string => Boolean(handle));
}

export type HeroStyle = "classic" | "promo";
export type StoreTemplateId = "1" | "2";

export type StoreBrand = {
  name: string;
  /** Store handle for API routing when the host is a custom domain. */
  handle?: string | null;
  currency: string;
  brand_color: string | null;
  logo_url: string | null;
  logo_mode?: "" | "text" | "image";
  brand_image_url?: string;
  phone: string | null;
  tagline: string;
  description: string;
  banner_url: string;
  video_url: string;
  video_poster_url: string;
  cta_label: string;
  cta_url: string;
  hero_style: HeroStyle;
  store_template: StoreTemplateId;
  store_look?: string;
  show_featured?: boolean;
  show_bio?: boolean;
  show_whatsapp_button?: boolean;
  show_whatsapp_widget?: boolean;
  ukema_greeting?: string;
  ukema_pill?: string;
  ukema_offer_title?: string;
  ukema_offer_body?: string;
  ukema_offer_button?: string;
  ukema_offer_url?: string;
  ukema_press?: string;
  ukema_help_heading?: string;
  ukema_about_heading?: string;
  ukema_posts_heading?: string;
  ukema_news_heading?: string;
  ukema_news_body?: string;
  ukema_youtube?: string;
  ukema_instagram?: string;
  ukema_tiktok?: string;
  ukema_x?: string;
  ukema_linkedin?: string;
  ukema_faq?: string;
  font?: string;
  orisis_about?: string;
  orisis_about_line?: string;
  orisis_work_deck?: string;
  orisis_blog_deck?: string;
  orisis_show_work?: boolean;
  orisis_show_blog?: boolean;
  orisis_show_updates?: boolean;
  campus_lead?: string;
  campus_bio?: string;
  campus_syllabus?: string[];
  campus_faq?: Array<{ q: string; a: string }>;
  theme_mode?: string;
  hide_yangaa_branding?: boolean;
  meta_pixel_id?: string;
  tiktok_pixel_id?: string;
  gtm_id?: string;
  city: string | null;
  email: string | null;
  payments: string[];
  pay: import("@/lib/shop/payments").PublicPay;
};

export type CartLine = {
  id: string;
  title: string;
  quantity: number;
  price: number;
  variant_id?: string | null;
  image?: string | null;
  image_alt?: string | null;
  stock?: number | null;
  variant_title?: string | null;
  compare_at_price?: number | null;
  product_type?: string | null;
  is_digital?: boolean | null;
  tags?: string[] | null;
};

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function variantStock(variant?: StoreVariant | null): number | null {
  if (!variant) return null;
  const items = asArray(variant.inventory_items);
  if (!items.length) return null;
  const levels = items.flatMap((item) => asArray(item.inventory_levels));
  if (!levels.length) return null;
  return levels.reduce((sum, level) => sum + Number(level.available ?? 0), 0);
}

export function productStock(product: StoreProduct): number | null {
  const variants = product.product_variants ?? [];
  if (!variants.length) return 0;
  const stocks = variants.map(variantStock);
  if (stocks.every((stock) => stock == null)) return null;
  return stocks.reduce<number>((sum, stock) => sum + (stock ?? 0), 0);
}

export function productPurchasable(product: StoreProduct) {
  if (product.is_digital) return (product.product_variants ?? []).length > 0;
  const stock = productStock(product);
  if (stock == null) return (product.product_variants ?? []).length > 0;
  return stock > 0;
}

export function primaryVariant(product: StoreProduct) {
  return (product.product_variants ?? []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0] ?? null;
}

export function sortedMedia(product: { product_media?: StoreMedia[] | null }) {
  return (product.product_media ?? [])
    .filter((item) => item.src)
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

export function isVideoMedia(item: { src?: string | null; media_type?: string | null }) {
  if ((item.media_type || "").toLowerCase() === "video") return true;
  return /\.(mp4|webm)(\?|#|$)/i.test(item.src || "");
}

export function imageMedia(product: { product_media?: StoreMedia[] | null }) {
  return sortedMedia(product).filter((item) => item.src && !isVideoMedia(item));
}

export function productHasImage(product: { product_media?: StoreMedia[] | null } | null | undefined) {
  return Boolean(product && imageMedia(product).length);
}

export function listableProducts<T extends { product_media?: StoreMedia[] | null }>(products: T[] | null | undefined) {
  return (products ?? []).filter((product) => productHasImage(product));
}

export function variantImage(product: StoreProduct, variant?: StoreVariant | null): StoreMedia | null {
  const media = sortedMedia(product);
  if (variant?.image_id) {
    const match = media.find((item) => item.id === variant.image_id);
    if (match) return match;
  }
  return media[0] ?? null;
}

export function stripHtml(value?: string | null) {
  return (value || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function digitsOnly(value?: string | null) {
  return (value || "").replace(/\D/g, "");
}

export function validPhone(value: string) {
  const digits = digitsOnly(value);
  return digits.length >= 10 && digits.length <= 15;
}

export function phoneFromText(value?: string | null) {
  const matches = String(value || "").match(/(?:\+?234|0)[\s-]?[\d\s-]{8,13}/g) || [];
  for (const raw of matches) {
    if (validPhone(raw)) return raw.trim();
  }
  return "";
}

export function whatsappHref(phone?: string | null, text?: string) {
  const digits = digitsOnly(phone);
  if (!digits) return "";
  // Already international (no trunk 0), or legacy NG local starting with 0.
  const intl = digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
  const url = new URL(`https://wa.me/${intl}`);
  if (text) url.searchParams.set("text", text);
  return url.toString();
}

export { paymentLabel } from "@/lib/shop/payments";

const PRODUCT_RELATIONS =
  "product_variants(id, title, price, compare_at_price, option1, option2, option3, image_id, position, requires_shipping, inventory_items(inventory_levels(available))), product_media(id, src, alt, position, media_type), product_options(name, position, product_option_values(value, position))";

/**
 * Catalog select without digital columns.
 * Migration 0013 (`is_digital`, …) is optional — selecting those fields before it is applied
 * returns 400 and empties the whole storefront, so keep them off the default path.
 */
export const PRODUCT_SELECT = `id, handle, title, body_html, created_at, vendor, product_type, tags, ${PRODUCT_RELATIONS}`;

/** Full select once migration 0013 is applied (digital goods). */
export const PRODUCT_SELECT_WITH_DIGITAL = `id, handle, title, body_html, created_at, vendor, product_type, tags, is_digital, digital_filename, digital_content_type, digital_size_bytes, ${PRODUCT_RELATIONS}`;
