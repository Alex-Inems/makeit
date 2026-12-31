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
  if (lower.includes("ticket") || lower.includes("masterclass")) return "Ticket";
  if (lower.includes("course") || lower.includes("membership")) return "Course";
  if (lower.includes("service")) return "Service";
  if (lower.includes("booking")) return "Booking";
  if (lower.includes("subscription")) return "Subscription";
  if (lower.includes("community")) return "Community";
  if (lower.includes("stream")) return "Stream";
  if (lower.includes("bundle")) return "Bundle";
  if (lower.includes("digital") || product.is_digital) return "Digital";
  return key.length > 18 ? "" : key;
}

export function productCardCta(product: Pick<StoreProduct, "product_type" | "is_digital">) {
  const chip = productTypeChip(product);
  if (chip === "Ticket") return "Get";
  if (chip === "Course" || chip === "Membership") return "Enroll";
  if (chip === "Service" || chip === "Booking") return "Book";
  if (chip === "Subscription" || chip === "Community") return "Join";
  if (chip === "Digital" || chip === "Stream" || chip === "Bundle") return "Get";
  return "Add";
}

export type OfferKind = "download" | "stream" | "course" | "book";

export function offerKind(product: Pick<StoreProduct, "product_type" | "is_digital">): OfferKind {
  const chip = productTypeChip(product);
  if (chip === "Stream") return "stream";
  if (chip === "Course" || chip === "Membership") return "course";
  if (chip === "Digital" || chip === "Bundle" || product.is_digital) return "download";
  return "book";
}

export function offerCta(product: Pick<StoreProduct, "product_type" | "is_digital">) {
  const kind = offerKind(product);
  if (kind === "stream") return "Pay to stream";
  if (kind === "course") return "Enroll";
  if (kind === "download") return "Pay for the download";
  return "Book";
}

export function offerNote(product: Pick<StoreProduct, "product_type" | "is_digital">) {
  const kind = offerKind(product);
  if (kind === "stream") return "Pay once. Streaming opens after payment.";
  if (kind === "course") return "Pay once. The course opens after payment.";
  if (kind === "download") return "Pay once. The download opens after payment.";
  return "Pay to book this service.";
}

export function productPageCta(product: Pick<StoreProduct, "product_type" | "is_digital">) {
  const chip = productTypeChip(product);
  if (product.is_digital && !chip) return "Add download to cart";
  if (chip === "Ticket") return "Get ticket";
  if (chip === "Course" || chip === "Membership") return "Enroll now";
  if (chip === "Service" || chip === "Booking") return "Book now";
  if (chip === "Subscription" || chip === "Community") return "Join now";
  if (chip === "Digital" || chip === "Stream") return "Add download to cart";
  if (chip === "Bundle") return "Get bundle";
  return "Add to Cart";
}
