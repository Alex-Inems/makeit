import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Shop } from "@/lib/shop/shop";
import { parsePayments, publicPay } from "@/lib/shop/payments";
import { shopSlug } from "@/lib/shop/url";
import { phoneFromText, validPhone } from "./model";
import { layoutForLook } from "./templates";
import type { StoreBrand } from "./model";

type BrandJson = {
  tagline?: string;
  slogan?: string;
  description?: string;
  banner_url?: string;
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
};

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
    phone: phone || null,
    tagline: String(brand.tagline || brand.slogan || "").trim(),
    description: String(brand.description || "").trim(),
    banner_url: String(brand.banner_url || "").trim(),
    video_url: String(brand.video_url || "").trim(),
    video_poster_url: String(brand.video_poster_url || "").trim(),
    cta_label: String(brand.cta_label || "Shop products").trim() || "Shop products",
    cta_url: String(brand.cta_url || "#products").trim() || "#products",
    hero_style: heroStyle(brand.hero_style),
    store_template: layoutForLook(brand.store_look, brand.store_template),
    store_look: brand.store_look || "tuntun",
    show_featured: brand.show_featured !== false,
    show_bio: brand.show_bio !== false,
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
