import { grokJson, hasXai } from "@/lib/xai/client";
import { handleize } from "./handle";
import { suggestedPreset } from "@/lib/themes/presets";

export type SeedProduct = {
  title: string;
  product_type: string;
  tags: string[];
  price: number;
  compare_at_price?: number | null;
  inventory: number;
  description_html: string;
  collection: string;
  image_prompt: string;
};

export type SeedCollection = { title: string; handle: string; description: string };

export type SeedTestimonial = { quote: string; name: string; city: string };

export type SeedStoreContent = {
  announcement: string;
  hero_heading: string;
  hero_body: string;
  hero_button: string;
  hero_image_prompt: string;
  story_heading: string;
  story_body: string;
  featured_heading: string;
  footer_tagline: string;
  newsletter_heading: string;
  newsletter_body: string;
  about_html: string;
  contact_html: string;
  faq_html: string;
  policies: { privacy: string; refund: string; terms: string; shipping: string };
  collections: SeedCollection[];
  products: SeedProduct[];
  articles: Array<{ title: string; summary: string; body_html: string }>;
  testimonials: SeedTestimonial[];
  menu: Array<{ title: string; url: string }>;
};

export type SeedShopInput = {
  name: string;
  email: string;
  city?: string | null;
  currency: string;
  country_code: string;
  industry?: string | null;
  firstName?: string | null;
};

const COUNTRIES: Record<string, string> = {
  NG: "Nigeria",
  GH: "Ghana",
  KE: "Kenya",
  US: "United States",
  GB: "United Kingdom",
};

export async function generateStoreContent(shop: SeedShopInput): Promise<SeedStoreContent> {
  const fallback = fallbackStoreContent(shop);
  if (!hasXai()) return fallback;
  try {
    const country = COUNTRIES[shop.country_code] || shop.country_code;
    const city = shop.city?.trim() || (shop.country_code === "NG" ? "Lagos" : country);
    const grok = grokJson<SeedStoreContent>(
      "You are a senior ecommerce copywriter and merchandiser for MAKEIT. Return only valid JSON. Write original, specific, sellable copy that sounds like this real shop — use the store name, owner, city, and industry. HTML may use p, h3, ul, li, strong. No script tags. Prices are integers in the shop currency major units (not kobo/cents).",
      `Build a launch-ready online store for this merchant.
Store name: ${shop.name}
Owner: ${shop.firstName || "Owner"}
Email: ${shop.email}
Industry: ${shop.industry || "General retail"}
City: ${city}
Country: ${country}
Currency: ${shop.currency}
Theme style: ${suggestedPreset(shop.industry)}

JSON shape:
{
  "announcement": "short bar text mentioning ${city} shipping or pickup",
  "hero_heading": "5-7 words, brand voice",
  "hero_body": "one sentence naming ${city} and the craft",
  "hero_button": "2-3 words",
  "hero_image_prompt": "wide editorial photograph, no text, matching the industry and ${city} light",
  "story_heading": "short",
  "story_body": "2 sentences naming ${shop.firstName || "the founder"} and ${city}",
  "featured_heading": "short collection title",
  "footer_tagline": "one sentence about the shop",
  "newsletter_heading": "short",
  "newsletter_body": "one sentence inviting email updates from ${shop.name}",
  "about_html": "3 short HTML paragraphs about the real business, ${city}, and ${shop.industry || "retail"}",
  "contact_html": "HTML with email ${shop.email}, ${city}, hours, and how to order",
  "faq_html": "HTML with 4 h3 questions about orders, delivery in ${city}, ${shop.currency} payments, returns",
  "policies": { "privacy": "mention ${shop.email}", "refund": "14 days, ${shop.email}", "terms": "${city} law", "shipping": "ships from ${city}" },
  "collections": [{ "title": "", "handle": "kebab-case", "description": "one sentence" }, { "...": "2 more, never named all" }],
  "products": [{ "title": "specific product name", "product_type": "", "tags": ["tag"], "price": 0, "compare_at_price": null, "inventory": 24, "description_html": "<p>two sentences</p>", "collection": "matching collection handle", "image_prompt": "photorealistic catalog photo of that exact product, studio daylight, linen or stone surface, no text, no logos, 3:4" }],
  "articles": [{ "title": "", "summary": "one sentence", "body_html": "<p></p><p></p>" }, { "title": "second journal post", "summary": "", "body_html": "<p></p><p></p>" }],
  "testimonials": [{ "quote": "one sentence from a customer in ${city}", "name": "first name", "city": "${city}" }, { "quote": "", "name": "", "city": "" }, { "quote": "", "name": "", "city": "" }],
  "menu": [{ "title": "Shop", "url": "/collections/all" }, { "title": "Collections", "url": "/collections" }, { "title": "Journal", "url": "/blogs/news" }, { "title": "About", "url": "/pages/about" }, { "title": "Contact", "url": "/pages/contact" }]
}

Create exactly 8 products with realistic ${shop.currency} prices that a ${shop.industry || "retail"} shop in ${city} would actually sell. Do not use lorem or placeholder names.`,
    )
      .then((content) => {
        if (!content || typeof content !== "object") return fallback;
        return normalizeContent(shop, content);
      })
      .catch(() => fallback);
    const content = await Promise.race([
      grok,
      new Promise<SeedStoreContent>((resolve) => {
        setTimeout(() => resolve(fallback), 12000);
      }),
    ]);
    return content;
  } catch (error) {
    console.error("[generateStoreContent]", error instanceof Error ? error.message : error);
    return fallback;
  }
}

function normalizeContent(shop: SeedShopInput, raw: SeedStoreContent): SeedStoreContent {
  const fallback = fallbackStoreContent(shop);
  const rawCollections = Array.isArray(raw.collections) ? raw.collections : [];
  const rawProducts = Array.isArray(raw.products) ? raw.products : [];
  const collections = (rawCollections.length ? rawCollections : fallback.collections)
    .slice(0, 4)
    .map((item) => ({
      title: String(item.title || "Collection"),
      handle: handleize(item.handle || item.title),
      description: String(item.description || ""),
    }));
  const products = (rawProducts.length ? rawProducts : fallback.products).slice(0, 8).map((product, index) => {
    const base = fallback.products[index % fallback.products.length];
    const title = String(product.title || "").trim() || base.title;
    const description = String(product.description_html || base.description_html || `<p>${title}</p>`);
    return {
      ...base,
      ...product,
      title,
      product_type: String(product.product_type || base.product_type || "Retail"),
      description_html: description,
      price: Math.min(9999999, Math.max(1, Math.round(Number(product.price) || base.price))),
      compare_at_price: (() => {
        const compare = Number(product.compare_at_price);
        return Number.isFinite(compare) && compare > 0 ? Math.round(compare) : null;
      })(),
      inventory: Math.max(4, Math.round(Number(product.inventory) || 18)),
      collection: handleize(product.collection || collections[0]?.handle || "featured"),
      tags: Array.isArray(product.tags) ? product.tags.map(String).slice(0, 6) : [],
      image_prompt: String(product.image_prompt || `Photorealistic studio photograph of ${title}, no text, no logos.`),
    };
  });
  return {
    ...fallback,
    ...raw,
    hero_image_prompt: raw.hero_image_prompt || fallback.hero_image_prompt,
    footer_tagline: raw.footer_tagline || fallback.footer_tagline,
    newsletter_heading: raw.newsletter_heading || fallback.newsletter_heading,
    newsletter_body: raw.newsletter_body || fallback.newsletter_body,
    collections,
    products,
    articles: (raw.articles?.length ? raw.articles : fallback.articles).slice(0, 2),
    testimonials: (raw.testimonials?.length ? raw.testimonials : fallback.testimonials)
      .slice(0, 3)
      .map((item) => ({
        quote: String(item.quote || "").trim() || "Beautiful pieces and a clear order process.",
        name: String(item.name || "A customer").trim(),
        city: String(item.city || shop.city || "Lagos").trim(),
      })),
    menu: raw.menu?.length ? raw.menu : fallback.menu,
    policies: { ...fallback.policies, ...(raw.policies || {}) },
  };
}

export function fallbackStoreContent(shop: SeedShopInput): SeedStoreContent {
  const city = shop.city?.trim() || "Lagos";
  const owner = shop.firstName || "the founder";
  const industry = shop.industry || "retail";
  const name = shop.name;
  const price = shop.currency === "NGN" ? 18500 : shop.currency === "GHS" ? 320 : shop.currency === "KES" ? 4200 : 48;
  const catalog = fallbackCatalog(industry, price);
  return {
    announcement: `Ships from ${city} · Built for ${industry.toLowerCase()}`,
    hero_heading: name,
    hero_body: `${industry} from ${city}, made to order and ready this week.`,
    hero_button: "Shop now",
    hero_image_prompt: `Wide editorial photograph of a ${industry.toLowerCase()} atelier in ${city}, soft daylight, no text, no logos, cinematic still.`,
    story_heading: `From ${owner}`,
    story_body: `${name} started in ${city} to bring better ${industry.toLowerCase()} to people who care how things are made.`,
    featured_heading: "Selected",
    footer_tagline: `${name} is a ${industry.toLowerCase()} house in ${city}. Questions go to ${shop.email}.`,
    newsletter_heading: "Stay close",
    newsletter_body: `New drops, restocks, and notes from ${name} in ${city}.`,
    about_html: `<p>${name} is a ${industry.toLowerCase()} house based in ${city}.</p><p>${owner} built this shop for customers who want considered pieces, clear prices, and delivery they can trust.</p><p>Write to ${shop.email} for wholesale, sizing, or custom requests.</p>`,
    contact_html: `<p>Email <strong>${shop.email}</strong></p><p>${city}</p><p>We reply on business days. Include your order number if you have one.</p>`,
    faq_html: `<h3>How long is delivery?</h3><p>Most ${city} orders leave within 2–4 working days.</p><h3>What can I pay with?</h3><p>Bank transfer (OPay and other wallets), Paystack, a payment link, or pay on delivery. Prices are in ${shop.currency}.</p><h3>Can I return an item?</h3><p>Unused items can be returned within 14 days.</p><h3>Do you wholesale?</h3><p>Yes — email ${shop.email}.</p>`,
    policies: {
      privacy: `${name} collects account and order data only to fulfill purchases and support customers at ${shop.email}.`,
      refund: `Request a refund within 14 days of delivery for unused items. Contact ${shop.email}.`,
      terms: `Use of ${name} is subject to applicable law in ${city}.`,
      shipping: `${name} ships from ${city}. Times depend on your location and stock.`,
    },
    collections: catalog.collections,
    products: catalog.products,
    articles: [
      {
        title: `Welcome to ${name}`,
        summary: `How ${owner} started this ${industry.toLowerCase()} shop in ${city}.`,
        body_html: `<p>${name} is open. Explore the catalog, then write ${shop.email} if you need a hand.</p>`,
      },
      {
        title: `How we ship from ${city}`,
        summary: "Packing, pickup, and what to expect after you order.",
        body_html: `<p>Orders are packed in ${city} and sent with tracking where available.</p>`,
      },
    ],
    testimonials: [
      { quote: `Ordered from ${name} and it arrived packed with care.`, name: "Amaka", city },
      { quote: `Exactly what I wanted — clear prices, no fuss.`, name: "Tunde", city },
      { quote: `${owner} answered every question before I paid.`, name: "Chioma", city },
    ],
    menu: [
      { title: "Shop", url: "/collections/all" },
      { title: "Collections", url: "/collections" },
      { title: "Journal", url: "/blogs/news" },
      { title: "About", url: "/pages/about" },
      { title: "Contact", url: "/pages/contact" },
    ],
  };
}

function fallbackCatalog(industry: string, price: number) {
  const value = industry.toLowerCase();
  if (value.includes("food") || value.includes("drink")) {
    return pack(
      [
        ["Kitchen", "kitchen", "Everyday cooking"],
        ["Pantry", "pantry", "Store-cupboard staples"],
        ["Gifts", "gifts", "Ready to wrap"],
      ],
      [
        ["Palm oil 750ml", "Oil", "Cold-filtered red palm oil."],
        ["Ofada rice 2kg", "Grains", "Local ofada, stone-picked."],
        ["Suya spice tin", "Spice", "House suya blend."],
        ["Ginger shot 6-pack", "Drink", "Fresh ginger and lemon."],
        ["Honey 500ml", "Pantry", "Wild honey, unfiltered."],
        ["Plantain chips", "Snack", "Lightly salted, kettle cooked."],
        ["Zobo concentrate", "Drink", "Hibiscus, ginger, clove."],
        ["Gift crate", "Gift", "A tasting crate for new customers."],
      ],
      price,
    );
  }
  if (value.includes("beauty")) {
    return pack(
      [
        ["Face", "face", "Daily skin"],
        ["Body", "body", "Oils and butters"],
        ["Sets", "sets", "Ritual kits"],
      ],
      [
        ["Shea butter 250ml", "Body", "Unrefined northern shea."],
        ["Black soap bar", "Face", "Traditional black soap, unscented."],
        ["Hibiscus toner", "Face", "Aloe and hibiscus water."],
        ["Body oil 100ml", "Body", "Coconut and baobab."],
        ["Lip balm trio", "Sets", "Shea, cocoa, honey."],
        ["Clay mask", "Face", "Kaolin for weekly use."],
        ["Hair growth oil", "Body", "Rosemary and mint."],
        ["Travel kit", "Sets", "Five minis in a pouch."],
      ],
      price,
    );
  }
  if (value.includes("electronic")) {
    return pack(
      [
        ["Audio", "audio", "Listen better"],
        ["Power", "power", "Charge and backup"],
        ["Accessories", "accessories", "Cables and cases"],
      ],
      [
        ["Wireless earbuds", "Audio", "24-hour case, USB-C."],
        ["Desk lamp", "Home", "USB-C, three temperatures."],
        ["Power bank 20k", "Power", "Two-port fast charge."],
        ["Braided cable 2m", "Accessories", "USB-C to USB-C."],
        ["Laptop sleeve 14", "Accessories", "Padded canvas sleeve."],
        ["BT speaker", "Audio", "IPX4, 12-hour battery."],
        ["Wall charger 30W", "Power", "GaN, fold-flat plug."],
        ["Phone stand", "Accessories", "Aluminium, adjustable."],
      ],
      Math.round(price * 1.4),
    );
  }
  return pack(
    [
      ["New", "new", "Just in"],
      ["Ready to wear", "ready-to-wear", "Cut for this climate"],
      ["Accessories", "accessories", "Finish the look"],
    ],
    [
      ["Ankara day dress", "Apparel", "Easy dress cut for heat."],
      ["Linen shirt", "Apparel", "Breathable, relaxed collar."],
      ["Canvas tote", "Accessories", "Heavy canvas, one pocket."],
      ["Wrap skirt", "Apparel", "Midi wrap, hidden button."],
      ["Cap", "Accessories", "Unstructured cotton cap."],
      ["Lounge set", "Apparel", "Top and trouser in matching cloth."],
      ["Belt bag", "Accessories", "Zip pouch on a strap."],
      ["Occasion blouse", "Apparel", "Soft volume sleeve."],
    ],
    price,
  );
}

function pack(collections: Array<[string, string, string]>, products: Array<[string, string, string]>, price: number) {
  return {
    collections: collections.map(([title, handle, description]) => ({ title, handle, description })),
    products: products.map(([title, product_type, blurb], index) => ({
      title,
      product_type,
      tags: [product_type.toLowerCase()],
      price: price + index * Math.round(price * 0.12),
      compare_at_price: index % 3 === 0 ? Math.round((price + index * Math.round(price * 0.12)) * 1.15) : null,
      inventory: 12 + index * 3,
      description_html: `<p>${blurb}</p>`,
      collection: collections[index % collections.length][1],
      image_prompt: `Photorealistic studio photograph of ${title}, ${blurb} Soft daylight, linen backdrop, no text, no watermark, commercial catalog style.`,
    })),
  };
}
