import { emptyPay } from "@/lib/shop/payments";
import type { StoreBrand } from "./model";

export const emptyStoreBrand: StoreBrand = {
  name: "Store",
  currency: "NGN",
  brand_color: "#E87B45",
  logo_url: null,
  phone: null,
  tagline: "",
  description: "",
  banner_url: "",
  video_url: "",
  video_poster_url: "",
  cta_label: "Shop products",
  cta_url: "#products",
  hero_style: "classic",
  store_template: "1",
  store_look: "tuntun",
  show_featured: true,
  show_bio: true,
  city: null,
  email: null,
  payments: ["transfer", "cash"],
  pay: emptyPay,
};

export const DEFAULT_CTA_LABEL = "Shop products";
export const DEFAULT_CTA_URL = "#products";
export const DEFAULT_KICKER = "Open for orders";
export const DEFAULT_DESCRIPTION =
  "Browse products, add them to your cart, and place your order with your name, phone, and delivery address.";
export const DEFAULT_CLOSER_TITLE = "Ready to order?";
export const DEFAULT_CLOSER_BODY =
  "Add items to your cart, then check out with your name, phone, and delivery address. Delivery is confirmed after you place the order.";
export const DEFAULT_DELIVERY = "Delivery times depend on your location.";
export const DEFAULT_PAYMENTS = "Pay on delivery, bank transfer (OPay and others), and Paystack";

export function defaultTagline(name: string) {
  const store = name.trim() || "this store";
  return `Shop ${store}. Pay on delivery or by transfer.`;
}

export function brandCopy(brand: StoreBrand) {
  return {
    kicker: brand.city ? `Ships from ${brand.city}` : DEFAULT_KICKER,
    tagline: brand.tagline || defaultTagline(brand.name),
    description: brand.description || DEFAULT_DESCRIPTION,
    ctaLabel: brand.cta_label || DEFAULT_CTA_LABEL,
    ctaUrl: brand.cta_url || DEFAULT_CTA_URL,
  };
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function scrollToHash(event: { preventDefault: () => void }, href: string) {
  if (!href.startsWith("#")) return;
  const node = document.getElementById(href.slice(1));
  if (!node) return;
  event.preventDefault();
  node.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  node.focus({ preventScroll: true });
}
