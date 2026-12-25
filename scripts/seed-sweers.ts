/**
 * Creates the Sweers hoodie test shop with 10 products + images.
 * Usage: npx --yes tsx --env-file=.env.local scripts/seed-sweers.ts
 */
import { createClient } from "@supabase/supabase-js";
import { shopDomainColumn } from "../backend/shop/domain-column";
import { provisionShop } from "../backend/shop/provision";
import { nairaToKobo } from "../backend/shop/money";
import { handleize } from "../backend/shop/handle";
import { storefrontOrigin } from "../backend/shop/url";

const PRODUCTS: Array<{
  title: string;
  price: number;
  compare?: number;
  colors: string[];
  images: string[];
  blurb: string;
}> = [
  {
    title: "Classic Black Hoodie",
    price: 28000,
    compare: 32000,
    colors: ["Black"],
    blurb: "Heavyweight fleece pullover with a clean kangaroo pocket.",
    images: [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
  {
    title: "Cream Oversized Hoodie",
    price: 32000,
    colors: ["Cream"],
    blurb: "Relaxed drop-shoulder fit in soft cream fleece.",
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
  {
    title: "Olive Zip Hoodie",
    price: 35000,
    compare: 39000,
    colors: ["Olive"],
    blurb: "Full-zip hoodie with metal hardware and brushed lining.",
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
  {
    title: "Navy College Hoodie",
    price: 30000,
    colors: ["Navy"],
    blurb: "Campus classic with ribbed cuffs and a roomy hood.",
    images: [
      "https://images.unsplash.com/photo-1578587018452-892baccfdc31?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
  {
    title: "Charcoal Heavyweight",
    price: 38000,
    colors: ["Charcoal"],
    blurb: "Dense 400gsm fleece built for cooler evenings.",
    images: [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&h=1125&q=80&sat=-100",
      "https://images.unsplash.com/photo-1523381210434-271e8be1f32b?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
  {
    title: "Sand Cropped Hoodie",
    price: 27000,
    colors: ["Sand"],
    blurb: "Cropped length with raw hem — easy over high-waist denim.",
    images: [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
  {
    title: "Forest Green Pullover",
    price: 31000,
    colors: ["Forest"],
    blurb: "Deep green pullover with double-lined hood.",
    images: [
      "https://images.unsplash.com/photo-1618354691438-25bc04394c6d?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&h=1125&q=80&hue=120",
    ],
  },
  {
    title: "Stone Grey Fleece",
    price: 29000,
    colors: ["Stone"],
    blurb: "Everyday mid-grey hoodie with soft hand feel.",
    images: [
      "https://images.unsplash.com/photo-1620799139834-6b8e84536285?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
  {
    title: "Burgundy Varsity Hoodie",
    price: 36000,
    compare: 42000,
    colors: ["Burgundy"],
    blurb: "Varsity-inspired burgundy with contrast drawcords.",
    images: [
      "https://images.unsplash.com/photo-1564557289584-9bb6800f1f4d?auto=format&fit=crop&w=900&h=1125&q=80",
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&h=1125&q=80&hue=330",
    ],
  },
  {
    title: "White Essential Hoodie",
    price: 26000,
    colors: ["White"],
    blurb: "Crisp white essential — layer it or wear solo.",
    images: [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&h=1125&q=80&sat=-80&bri=20",
      "https://images.unsplash.com/photo-1620799140188-3b2a02fd9a77?auto=format&fit=crop&w=900&h=1125&q=80",
    ],
  },
];

function db() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function ensureHoodiesCollection(shopId: string) {
  const client = db();
  const { data } = await client
    .from("collections")
    .upsert(
      {
        shop_id: shopId,
        title: "Hoodies",
        handle: "hoodies",
        body_html: "<p>Everyday hoodies from Sweers.</p>",
        published_at: new Date().toISOString(),
      },
      { onConflict: "shop_id,handle" },
    )
    .select("id")
    .single();
  return data?.id as string | undefined;
}

async function insertHoodie(
  shopId: string,
  locationId: string | undefined,
  product: (typeof PRODUCTS)[number],
  index: number,
  hoodiesCollectionId?: string,
  allCollectionId?: string,
) {
  const client = db();
  const handle = handleize(product.title);
  const price = nairaToKobo(product.price);
  const compare = product.compare ? nairaToKobo(product.compare) : null;

  await client.from("products").delete().eq("shop_id", shopId).eq("handle", handle);

  const { data: row, error } = await client
    .from("products")
    .insert({
      shop_id: shopId,
      title: product.title,
      handle,
      body_html: `<p>${product.blurb}</p>`,
      vendor: "Sweers",
      product_type: "Hoodies",
      status: "active",
      tags: ["hoodie", "apparel", ...product.colors.map((c) => c.toLowerCase())],
      published_at: new Date().toISOString(),
      seo_title: product.title,
      seo_description: product.blurb.slice(0, 160),
    })
    .select("id")
    .single();
  if (error || !row) throw new Error(error?.message || `Failed to insert ${product.title}`);

  await client.from("product_options").insert({ product_id: row.id, name: "Color", position: 1 });
  const { data: variant } = await client
    .from("product_variants")
    .insert({
      product_id: row.id,
      shop_id: shopId,
      title: product.colors[0] || "Default Title",
      option1: product.colors[0] || null,
      sku: `SWR${String(index + 1).padStart(3, "0")}`,
      price,
      compare_at_price: compare,
    })
    .select("id, sku")
    .single();

  if (variant) {
    const { data: item } = await client
      .from("inventory_items")
      .insert({ shop_id: shopId, variant_id: variant.id, sku: variant.sku, tracked: true, cost: Math.round(price * 0.45) })
      .select("id")
      .single();
    if (item && locationId) {
      await client.from("inventory_levels").insert({ inventory_item_id: item.id, location_id: locationId, available: 24 });
    }
  }

  await client.from("product_media").insert(
    product.images.map((src, position) => ({
      product_id: row.id,
      src,
      alt: `${product.title} ${position + 1}`,
      position: position + 1,
      media_type: "image",
    })),
  );

  const links = [];
  if (hoodiesCollectionId) links.push({ collection_id: hoodiesCollectionId, product_id: row.id, position: index + 1 });
  if (allCollectionId && allCollectionId !== hoodiesCollectionId) {
    links.push({ collection_id: allCollectionId, product_id: row.id, position: index + 1 });
  }
  if (links.length) await client.from("collection_products").upsert(links, { onConflict: "collection_id,product_id" });

  return row.id as string;
}

async function main() {
  const client = db();
  const domainCol = await shopDomainColumn();
  const { data: existing } = await client
    .from("shops")
    .select("*")
    .or(`${domainCol}.eq.sweers.lvh.me,name.eq.Sweers`)
    .maybeSingle();

  let shop = existing as Record<string, unknown> | null;
  if (!shop) {
    shop = (await provisionShop({
      name: "Sweers",
      email: "owner@sweers.test",
      city: "Lagos",
      currency: "NGN",
      country_code: "NG",
      industry: "fashion",
      phone: "+2348012345678",
      tagline: "Hoodies for every day",
      description: "Sweers makes heavyweight and everyday hoodies — soft fleece, clean fits, ready to ship.",
      brand_color: "#1f2937",
      policiesConsent: true,
      host: "localhost:3000",
    })) as Record<string, unknown>;
  }

  const shopId = String(shop.id);
  const shopDomain = String(shop.shop_domain ?? shop.myshopify_domain ?? "sweers.lvh.me");

  await client
    .from("shop_settings")
    .update({
      onboarding: { started: true, complete: true, color_set: true, look_set: true },
      brand: {
        industry: "fashion",
        tagline: "Hoodies for every day",
        description: "Sweers makes heavyweight and everyday hoodies — soft fleece, clean fits, ready to ship.",
        banner_url: "",
        video_url: "",
        video_poster_url: "",
        cta_label: "Shop hoodies",
        hero_style: "classic",
        cta_url: "#products",
        whatsapp: "+2348012345678",
      },
    })
    .eq("shop_id", shopId);

  const { data: location } = await client.from("locations").select("id").eq("shop_id", shopId).limit(1).maybeSingle();
  const { data: all } = await client.from("collections").select("id").eq("shop_id", shopId).eq("handle", "all").maybeSingle();
  const hoodiesId = await ensureHoodiesCollection(shopId);

  for (let i = 0; i < PRODUCTS.length; i++) {
    await insertHoodie(shopId, location?.id, PRODUCTS[i], i, hoodiesId, all?.id);
    console.log(`✓ ${PRODUCTS[i].title}`);
  }

  if (hoodiesId && PRODUCTS[0]?.images[0]) {
    await client.from("collections").update({ image_src: PRODUCTS[0].images[0] }).eq("id", hoodiesId);
  }

  const { data: accounts } = await client
    .from("accounts")
    .select("id,email")
    .in("email", ["inema9886@gmail.com", "brikoch56@gmail.com"]);
  for (const account of accounts ?? []) {
    const { error } = await client
      .from("account_shops")
      .upsert({ account_id: account.id, shop_id: shopId }, { onConflict: "account_id,shop_id" });
    console.log(error ? `link ${account.email}: ${error.message}` : `linked ${account.email}`);
  }

  const origin = storefrontOrigin("sweers", "localhost:3000");
  console.log("\nSweers is ready");
  console.log(`Shop id: ${shopId}`);
  console.log(`Domain:  ${shopDomain}`);
  console.log(`Store:   ${origin}`);
  console.log(`Admin:   http://localhost:3000/admin (select Sweers after login)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
