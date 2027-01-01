import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Shop } from "@/lib/shop/shop";
import { parsePayments, publicPay } from "@/lib/shop/payments";
import { shopSlug } from "@/lib/shop/url";
import { phoneFromText, validPhone } from "./model";
import { storeFont } from "./fonts";
import { DEFAULT_STORE_LOOK, layoutForLook, parseStoreLook } from "./templates";
import { campusFaq, campusLines } from "./campus-copy";
import type { StoreBrand } from "./model";

type BrandJson = {
  tagline?: string;
  slogan?: string;
  description?: string;
  banner_url?: string;
  brand_image_url?: string;
  logo_mode?: string;
  video_url?: string;
  video_poster_url?: string;
  whatsapp?: string;
  phone?: string;
  cta_label?: string;
  cta_url?: string;
  hero_style?: string;
  store_template?: string;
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
  campus_lead?: string;
  campus_bio?: string;
  campus_syllabus?: unknown;
  campus_faq?: unknown;
  orisis_show_work?: boolean;
  orisis_show_blog?: boolean;
  orisis_show_updates?: boolean;
  theme_mode?: string;
  hide_yangaa_branding?: boolean;
  integrations?: Record<string, { enabled?: boolean; pixel_id?: string; container_id?: string } | undefined>;
};

function ukemaText(value: unknown) {
  return String(value || "").trim();
}

function heroStyle(value?: string): "classic" | "promo" {
  return value === "promo" ? "promo" : "classic";
}

export function storeBrandFrom(shop: Shop, settings?: { brand?: BrandJson | null; payments?: unknown } | null): StoreBrand {
  const brand = settings?.brand ?? {};
  const pay = parsePayments(settings?.payments);
  const phone = shop.phone || brand.whatsapp || brand.phone || "";
  return {
    name: shop.name,
    handle: shopSlug(shop) || null,
    currency: shop.currency || "NGN",
    brand_color: shop.brand_color,
    logo_url: shop.logo_url,
    logo_mode: brand.logo_mode === "text" || brand.logo_mode === "image" ? brand.logo_mode : "",
    brand_image_url: ukemaText(brand.brand_image_url),
    phone: phone || null,
    tagline: String(brand.tagline || brand.slogan || "").trim(),
    description: String(brand.description || "").trim(),
    banner_url: String(brand.banner_url || "").trim(),
    video_url: String(brand.video_url || "").trim(),
    video_poster_url: String(brand.video_poster_url || "").trim(),
    cta_label: String(brand.cta_label || "Shop products").trim() || "Shop products",
    cta_url: String(brand.cta_url || "#products").trim() || "#products",
    hero_style: heroStyle(brand.hero_style),
    store_look: parseStoreLook(brand.store_look) || DEFAULT_STORE_LOOK,
    store_template: layoutForLook(parseStoreLook(brand.store_look) || DEFAULT_STORE_LOOK),
    show_featured: brand.show_featured !== false,
    show_bio: brand.show_bio !== false,
    show_whatsapp_button: brand.show_whatsapp_button !== false,
    show_whatsapp_widget: typeof brand.show_whatsapp_widget === "boolean" ? brand.show_whatsapp_widget : undefined,
    ukema_greeting: ukemaText(brand.ukema_greeting),
    ukema_pill: ukemaText(brand.ukema_pill),
    ukema_offer_title: ukemaText(brand.ukema_offer_title),
    ukema_offer_body: ukemaText(brand.ukema_offer_body),
    ukema_offer_button: ukemaText(brand.ukema_offer_button),
    ukema_offer_url: ukemaText(brand.ukema_offer_url),
    ukema_press: ukemaText(brand.ukema_press),
    ukema_help_heading: ukemaText(brand.ukema_help_heading),
    ukema_about_heading: ukemaText(brand.ukema_about_heading),
    ukema_posts_heading: ukemaText(brand.ukema_posts_heading),
    ukema_news_heading: ukemaText(brand.ukema_news_heading),
    ukema_news_body: ukemaText(brand.ukema_news_body),
    ukema_youtube: ukemaText(brand.ukema_youtube),
    ukema_instagram: ukemaText(brand.ukema_instagram),
    ukema_tiktok: ukemaText(brand.ukema_tiktok),
    ukema_x: ukemaText(brand.ukema_x),
    ukema_linkedin: ukemaText(brand.ukema_linkedin),
    ukema_faq: ukemaText(brand.ukema_faq),
    font: storeFont(brand.font)?.name || "",
    orisis_about: ukemaText(brand.orisis_about),
    orisis_about_line: ukemaText(brand.orisis_about_line),
    orisis_work_deck: ukemaText(brand.orisis_work_deck),
    orisis_blog_deck: ukemaText(brand.orisis_blog_deck),
    campus_lead: ukemaText(brand.campus_lead),
    campus_bio: ukemaText(brand.campus_bio),
    campus_syllabus: campusLines(brand.campus_syllabus),
    campus_faq: campusFaq(brand.campus_faq),
    orisis_show_work: brand.orisis_show_work !== false,
    orisis_show_blog: brand.orisis_show_blog !== false,
    orisis_show_updates: brand.orisis_show_updates !== false,
    theme_mode: brand.theme_mode === "light" || brand.theme_mode === "dark" ? brand.theme_mode : "",
    hide_yangaa_branding: Boolean(brand.hide_yangaa_branding),
    meta_pixel_id: brand.integrations?.meta?.enabled ? String(brand.integrations.meta.pixel_id || "").trim() : "",
    tiktok_pixel_id: brand.integrations?.["tiktok-pixel"]?.enabled ? String(brand.integrations["tiktok-pixel"].pixel_id || "").trim() : "",
    gtm_id: brand.integrations?.["google-tag-manager"]?.enabled ? String(brand.integrations["google-tag-manager"].container_id || "").trim() : "",
    city: shop.city,
    email: shop.customer_email || shop.email,
    payments: pay.supported,
    pay: publicPay(pay, {
      accountId: shop.bachs_account_id,
      destinationStatus: shop.bachs_payout_destination_status,
    }),
  };
}

export async function getStorefrontBrand(shop: Shop): Promise<StoreBrand> {
  const db = supabaseAdmin();
  const { data } = await db.from("shop_settings").select("brand, payments").eq("shop_id", shop.id).maybeSingle();
  const brand = storeBrandFrom(shop, data as { brand?: BrandJson; payments?: unknown } | null);
  if (validPhone(brand.phone || "")) return brand;
  const { data: policy } = await db.from("policies").select("body").eq("shop_id", shop.id).eq("handle", "contact-information").maybeSingle();
  const { data: page } = await db.from("pages").select("body_html").eq("shop_id", shop.id).eq("handle", "contact").maybeSingle();
  const found = phoneFromText(String(policy?.body || "")) || phoneFromText(String(page?.body_html || ""));
  return found ? { ...brand, phone: found } : brand;
}
