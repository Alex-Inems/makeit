import type { StoreProduct } from "./model";

const TYPE_CHIP: Record<string, string> = {
  "Digital Product": "Digital",
  "Ticket & Masterclass": "Ticket",
  Service: "Service",
  Subscription: "Subscription",
  "Physical Product": "",
  Bookings: "Booking",
  Bundle: "Bundle",
  "Course (Hosted on Yangaa)": "Course",
  "Stream online only video/audio": "Stream",
  "Flexible Subscription": "Subscription",
  Community: "Community",
  "Membership Course (Hosted on Yangaa) [BETA]": "Membership",
};

function typeKey(product: Pick<StoreProduct, "product_type" | "is_digital">) {
  const raw = String(product.product_type || "").trim();
  if (raw) return raw;
  return product.is_digital ? "Digital Product" : "";
}

export function productTypeChip(product: Pick<StoreProduct, "product_type" | "is_digital">) {
  const key = typeKey(product);
  if (!key) return "";
  if (key in TYPE_CHIP) return TYPE_CHIP[key];
  const lower = key.toLowerCase();
  if (lower.includes("physical") || lower.includes("hoodie") || lower.includes("apparel")) return "";
  if (lower.includes("ticket") || lower.includes("masterclass") || lower.includes("event")) return "Ticket";
  if (lower.includes("stream")) return "Stream";
  if (lower.includes("course") || lower.includes("membership") || lower.includes("pdf") || lower.includes("video")) return "Course";
  if (lower.includes("service")) return "Service";
  if (lower.includes("booking")) return "Booking";
  if (lower.includes("subscription")) return "Subscription";
  if (lower.includes("community")) return "Community";
  if (lower.includes("bundle")) return "Bundle";
  if (lower.includes("digital") || product.is_digital) return "Digital";
  return key.length > 18 ? "" : key;
}

type OfferProduct = Pick<StoreProduct, "product_type" | "is_digital" | "tags">;

function accessValue(product: OfferProduct) {
  const match = (product.tags || []).find((tag) => tag.toLowerCase().startsWith("access:"));
  return match ? match.slice(match.indexOf(":") + 1).trim().toLowerCase() : "";
}

function onlineOnly(product: OfferProduct) {
  const access = accessValue(product);
  return access === "view only" || access === "watch only";
}

export function productCardCta(product: OfferProduct) {
  return offerCta(product);
}

export type OfferKind = "download" | "stream" | "course" | "book" | "buy" | "register";

export function offerKind(product: OfferProduct): OfferKind {
  const chip = productTypeChip(product);
  const file = chip === "Stream" || chip === "Course" || chip === "Membership" || chip === "Digital" || chip === "Bundle" || Boolean(product.is_digital);
  if (chip === "Stream" || (file && onlineOnly(product))) return "stream";
  if (chip === "Ticket") return "register";
  if (chip === "Service" || chip === "Booking") return "book";
  if (chip === "Course" || chip === "Membership") return "course";
  if (chip === "Digital" || chip === "Bundle" || product.is_digital) return "download";
  return "buy";
}

export function offerCta(product: OfferProduct) {
  const chip = productTypeChip(product);
  const kind = offerKind(product);
  if (kind === "stream") return "Stream";
  if (kind === "register") return "Register";
  if (kind === "book") return "Book a service";
  if (kind === "course" || kind === "download") return "Download";
  if (chip === "Subscription" || chip === "Community") return "Join";
  return "Buy";
}

export function offerNote(product: OfferProduct) {
  const kind = offerKind(product);
  if (kind === "stream") return "Pay once. It opens online after payment.";
  if (kind === "course" || kind === "download") return "Pay once. The download opens after payment.";
  if (kind === "register") return "Register for this event.";
  if (kind === "book") return "Pay to book this service.";
  return "Pay to buy this.";
}

export function productPageCta(product: OfferProduct) {
  return offerCta(product);
}

export function takenLine(product: OfferProduct, count: number) {
  const times = count === 1 ? "1 time" : `${count} times`;
  const kind = offerKind(product);
  if (kind === "register" || kind === "book") return `Booked ${times}`;
  if (kind === "buy") return `Ordered ${times}`;
  return `Downloaded ${times}`;
}
