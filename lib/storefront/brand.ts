import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Shop } from "@/lib/shop/shop";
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
};

type PaymentsJson = { supported?: string[] };

export function storeBrandFrom(shop: Shop, settings?: { brand?: BrandJson | null; payments?: PaymentsJson | null } | null): StoreBrand {
  const brand = settings?.brand ?? {};
  const supported = settings?.payments?.supported;
  const phone = shop.phone || brand.whatsapp || brand.phone || "";
  return {
    name: shop.name,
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
    city: shop.city,
    email: shop.customer_email || shop.email,
    payments: supported?.length ? supported.map(String) : ["transfer", "cash", "card"],
  };
}

export async function getStorefrontBrand(shop: Shop): Promise<StoreBrand> {
  const { data } = await supabaseAdmin().from("shop_settings").select("brand, payments").eq("shop_id", shop.id).maybeSingle();
  return storeBrandFrom(shop, data as { brand?: BrandJson; payments?: PaymentsJson } | null);
}
