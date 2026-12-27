/**
 * Professional test shop: Lumen Atelier, 10 products, login ready.
 * Usage: npx --yes tsx --env-file=.env.local scripts/seed-lumen.ts
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { hashPassword } from "../backend/auth/password";
import { handleize } from "../backend/shop/handle";
import { nairaToKobo } from "../backend/shop/money";
import { storefrontOrigin } from "../backend/shop/url";

const EMAIL = "lumen.atelier@yangaa.test";
const PASSWORD = "LumenAtelier26";
const STORE = "Lumen Atelier";

const PRODUCTS: Array<{ title: string; price: number; compare?: number; type: string; body: string; image: string }> = [
  {
    title: "Stoneware Pour-Over Carafe",
    price: 18500,
    compare: 22000,
    type: "Table",
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "A matte stoneware carafe with a steady pour and a lid that sits flush. Fired in small batches so the glaze shifts slightly from piece to piece.",
  },
  {
    title: "Oat Linen Table Runner",
    price: 14500,
    type: "Textiles",
    image: "https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "Washed European linen in a warm oat tone. It softens with every wash and is long enough for a six-seat table with a quiet drop at each end.",
  },
  {
    title: "Cedarwood Candle, 220g",
    price: 9800,
    type: "Home",
    image: "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "Cedar, smoked birch, and a little orange peel. Poured into a reusable glass that burns evenly for about forty hours.",
  },
  {
    title: "Hand-Thrown Dinner Plate",
    price: 7200,
    type: "Table",
    image: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "A wide, slightly irregular plate with a satin glaze that does not scratch easily. Sold individually so you can build a set over time.",
  },
  {
    title: "Olive Oil Cruet",
    price: 11200,
    type: "Kitchen",
    image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "Clear glass with a controlled spout for finishing plates at the table. The stopper seals tightly enough to keep oil fresh on the counter.",
  },
  {
    title: "Charcoal Wool Throw",
    price: 42000,
    compare: 48000,
    type: "Textiles",
    image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "A dense wool throw in charcoal, finished with a simple hem. Large enough for a sofa and light enough to fold over a chair.",
  },
  {
    title: "Brass Task Lamp",
    price: 36000,
    type: "Lighting",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "An adjustable brass lamp with a linen shade. It takes a standard E27 bulb and stays steady on a desk or bedside table.",
  },
  {
    title: "Cotton Bath Sheet",
    price: 16500,
    type: "Bath",
    image: "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "Long-staple cotton with a close loop that dries quickly and stays soft. Oversized, with a hanging loop at the corner.",
  },
  {
    title: "Ceramic Bud Vase",
    price: 6500,
    type: "Objects",
    image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "A narrow vase for a single stem or a short bunch. The speckled clay shows through a thin white glaze.",
  },
  {
    title: "Black Tea Gift Tin",
    price: 8900,
    type: "Pantry",
    image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&h=1125&q=80",
    body: "Assam and a hint of bergamot, packed in a tin you can refill. Fifty grams, enough for about twenty-five cups.",
  },
];

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase env");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function main() {
  const client = db();
  const { data: created, error: authError } = await client.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Lumen", role: "merchant" },
  });
  if (authError && !/already|registered/i.test(authError.message)) throw new Error(authError.message);

  let authUserId = created?.user?.id;
  if (!authUserId) {
    const { data: listed } = await client.auth.admin.listUsers({ page: 1, perPage: 200 });
    authUserId = listed?.users?.find((user) => user.email?.toLowerCase() === EMAIL)?.id;
    if (authUserId) {
      const updated = await client.auth.admin.updateUserById(authUserId, { password: PASSWORD, email_confirm: true });
      if (updated.error) throw new Error(updated.error.message);
    }
  }
  if (!authUserId) throw new Error("Could not create the login");

  const passwordHash = await hashPassword(PASSWORD);
  const { data: existingAccount } = await client.from("accounts").select("id").eq("email", EMAIL).maybeSingle();
  let accountId = existingAccount?.id as string | undefined;
  if (accountId) {
    await client
      .from("accounts")
      .update({ password_hash: passwordHash, auth_user_id: authUserId, first_name: "Lumen", email_verified_at: new Date().toISOString() })
      .eq("id", accountId);
  } else {
    accountId = randomUUID();
    const { error } = await client.from("accounts").insert({
      id: accountId,
      email: EMAIL,
      password_hash: passwordHash,
      first_name: "Lumen",
      auth_user_id: authUserId,
      email_verified_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
  }

  const shopId = randomUUID();
  const domain = "lumen-atelier.lvh.me";
  const about = "Lumen Atelier edits tableware, textiles, and small objects for homes that want fewer, better things.";
  const { error: shopError } = await client.from("shops").insert({
    id: shopId,
    name: STORE,
    shop_domain: domain,
    primary_domain: domain,
    email: EMAIL,
    customer_email: EMAIL,
    currency: "NGN",
    country_code: "NG",
    city: "Lagos",
    timezone: "Africa/Lagos",
    iana_timezone: "Africa/Lagos",
    plan: "trial",
    brand_color: "#1f3d36",
    phone: "+2348090001122",
  });
  if (shopError) throw new Error(shopError.message);

  const now = new Date().toISOString();
  const setup = await Promise.all([
    client.from("shop_staff").insert({ shop_id: shopId, email: EMAIL, first_name: "Lumen", role: "owner" }),
    client.from("account_shops").insert({ account_id: accountId, shop_id: shopId, role: "owner" }),
    client.from("locations").insert({
      shop_id: shopId,
      name: "Shop location",
      city: "Lagos",
      country_code: "NG",
      fulfills_online_orders: true,
    }),
    client.from("shop_settings").insert({
      shop_id: shopId,
      checkout: { guest: true, tipping: false, marketing_consent: true },
      payments: { provider: "bachs", test_mode: true, supported: ["card", "opay", "transfer", "cash"] },
      privacy: { policies_consent: true, policies_consented_at: now },
      notifications: { inbox: [] },
      customer_accounts: { type: "optional" },
      onboarding: { started: true, complete: true, color_set: true, look_set: true, sell_mode: "store" },
      brand: {
        industry: "home",
        tagline: "Objects for a quieter home",
        description: about,
        banner_url: "",
        video_url: "",
        video_poster_url: "",
        cta_label: "Shop the edit",
        hero_style: "promo",
        cta_url: "#products",
        whatsapp: "+2348090001122",
        name: STORE,
        city: "Lagos",
      },
    }),
    client.from("domains").insert({ shop_id: shopId, host: domain, kind: "primary" }),
    client.from("collections").insert({
      shop_id: shopId,
      title: "All products",
      handle: "all",
      body_html: "<p>The current Lumen Atelier edit.</p>",
      published_at: now,
    }),
  ]);
  const failed = setup.find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);

  const { data: location } = await client.from("locations").select("id").eq("shop_id", shopId).limit(1).maybeSingle();
  const { data: all } = await client.from("collections").select("id").eq("shop_id", shopId).eq("handle", "all").maybeSingle();

  for (let index = 0; index < PRODUCTS.length; index++) {
    const product = PRODUCTS[index];
    const handle = handleize(product.title);
    const price = nairaToKobo(product.price);
    const compare = product.compare ? nairaToKobo(product.compare) : null;
    const { data: row, error } = await client
      .from("products")
      .insert({
        shop_id: shopId,
        title: product.title,
        handle,
        body_html: `<p>${product.body}</p>`,
        vendor: STORE,
        product_type: product.type,
        status: "active",
        tags: [product.type.toLowerCase(), "lumen"],
        published_at: new Date().toISOString(),
        seo_title: product.title,
        seo_description: product.body.slice(0, 160),
      })
      .select("id")
      .single();
    if (error || !row) throw new Error(error?.message || product.title);

    const sku = `LMN${String(index + 1).padStart(3, "0")}`;
    const { data: variant } = await client
      .from("product_variants")
      .insert({
        product_id: row.id,
        shop_id: shopId,
        title: "Default Title",
        sku,
        price,
        compare_at_price: compare,
      })
      .select("id")
      .single();
    if (variant) {
      const { data: item } = await client
        .from("inventory_items")
        .insert({ shop_id: shopId, variant_id: variant.id, sku, tracked: true, cost: Math.round(price * 0.4) })
        .select("id")
        .single();
      if (item && location?.id) {
        await client.from("inventory_levels").insert({ inventory_item_id: item.id, location_id: location.id, available: 20 });
      }
    }
    await client.from("product_media").insert({
      product_id: row.id,
      src: product.image,
      alt: product.title,
      position: 1,
      media_type: "image",
    });
    if (all?.id) {
      await client.from("collection_products").insert({ collection_id: all.id, product_id: row.id, position: index + 1 });
    }
    console.log(`ok ${product.title}`);
  }

  console.log("STORE_READY");
  console.log(storefrontOrigin(handleize(STORE), "localhost:3000"));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
