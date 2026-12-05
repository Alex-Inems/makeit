import { supabaseAdmin } from "@/lib/supabase/admin";
import { grokImage, hasXai } from "@/lib/xai/client";
import { listShopThemes, publishTheme, saveThemeSettings } from "@/lib/themes/load";
import { getThemePreset, suggestedPreset } from "@/lib/themes/presets";
import { handleize } from "./handle";
import { nairaToKobo } from "./money";
import { generateStoreContent, type SeedProduct, type SeedShopInput, type SeedStoreContent } from "./seed-content";

export async function seedLaunchStore(shop: {
  id: string;
  name: string;
  email: string;
  city?: string | null;
  currency: string;
  country_code: string;
  industry?: string | null;
  firstName?: string | null;
}) {
  const input: SeedShopInput = {
    name: shop.name,
    email: shop.email,
    city: shop.city,
    currency: shop.currency,
    country_code: shop.country_code,
    industry: shop.industry,
    firstName: shop.firstName,
  };
  const started = Date.now();
  const content = await generateStoreContent(input);
  console.info("[seedLaunchStore] copy", Date.now() - started, "ms", content.hero_heading);
  try {
    const applied = await applyStoreContent(shop.id, shop, content);
    console.info("[seedLaunchStore] catalog", Date.now() - started, "ms");
    scheduleLaunchImages(shop.id, content, applied.productIds, applied.collectionIds);
  } catch (error) {
    console.error("[applyStoreContent]", error instanceof Error ? error.message : error);
  }
  return content;
}

async function applyStoreContent(
  shopId: string,
  shop: { name: string; email: string; city?: string | null; currency: string; industry?: string | null },
  content: SeedStoreContent,
) {
  const db = supabaseAdmin();
  const now = new Date().toISOString();

  await db.from("pages").update({ body_html: safeHtml(content.about_html), published_at: now }).eq("shop_id", shopId).eq("handle", "about");
  await db.from("pages").update({ body_html: safeHtml(content.contact_html), published_at: now }).eq("shop_id", shopId).eq("handle", "contact");
  await db.from("pages").upsert(
    {
      shop_id: shopId,
      title: "FAQ",
      handle: "faq",
      body_html: safeHtml(content.faq_html),
      published_at: now,
    },
    { onConflict: "shop_id,handle" },
  );

  await Promise.all(
    [
      ["privacy-policy", content.policies.privacy],
      ["refund-policy", content.policies.refund],
      ["terms-of-service", content.policies.terms],
      ["shipping-policy", content.policies.shipping],
    ].map(([handle, body]) => db.from("policies").update({ body }).eq("shop_id", shopId).eq("handle", handle)),
  );

  const collectionIds = new Map<string, string>();
  const { data: all } = await db.from("collections").select("id").eq("shop_id", shopId).eq("handle", "all").maybeSingle();
  if (all?.id) collectionIds.set("all", all.id);
  await Promise.all(
    content.collections.map(async (collection) => {
      const handle = handleize(collection.handle || collection.title);
      const inserted = await db
        .from("collections")
        .upsert(
          {
            shop_id: shopId,
            title: collection.title,
            handle,
            body_html: `<p>${escapeText(collection.description)}</p>`,
            published_at: now,
          },
          { onConflict: "shop_id,handle" },
        )
        .select("id")
        .maybeSingle();
      if (inserted.data?.id) collectionIds.set(handle, inserted.data.id);
    }),
  );

  const { data: location } = await db.from("locations").select("id").eq("shop_id", shopId).limit(1).maybeSingle();
  const created = await Promise.all(
    content.products.map((product, index) => insertProduct(shopId, shop.name, product, location?.id, index)),
  );
  const productIds = created.filter(Boolean);
  await Promise.all(
    created.map(async (id, index) => {
      if (!id) return;
      const product = content.products[index];
      const collectionId = collectionIds.get(handleize(product.collection)) || collectionIds.get("all");
      const links = [];
      if (collectionId) {
        links.push({ collection_id: collectionId, product_id: id, position: index + 1 });
      }
      if (collectionIds.get("all") && collectionIds.get("all") !== collectionId) {
        links.push({ collection_id: collectionIds.get("all") as string, product_id: id, position: index + 1 });
      }
      if (links.length) await db.from("collection_products").upsert(links, { onConflict: "collection_id,product_id" });
    }),
  );

  const { data: blog } = await db.from("blogs").select("id").eq("shop_id", shopId).limit(1).maybeSingle();
  if (blog?.id) {
    try {
      await db.from("articles").insert(
        content.articles.map((article) => ({
          blog_id: blog.id,
          shop_id: shopId,
          title: article.title,
          handle: handleize(article.title),
          author: shop.name,
          summary_html: article.summary,
          body_html: safeHtml(article.body_html),
          published_at: now,
        })),
      );
    } catch (error) {
      console.error("[articles]", error instanceof Error ? error.message : error);
    }
  }

  const { data: menu } = await db.from("menus").select("id").eq("shop_id", shopId).eq("handle", "main-menu").maybeSingle();
  if (menu?.id) {
    await db.from("menu_items").delete().eq("menu_id", menu.id);
    await db.from("menu_items").insert(
      content.menu.map((item, position) => ({
        menu_id: menu.id,
        title: item.title,
        url: item.url,
        position: position + 1,
      })),
    );
  }
  const { data: footer } = await db.from("menus").select("id").eq("shop_id", shopId).eq("handle", "footer").maybeSingle();
  if (footer?.id) {
    await db.from("menu_items").delete().eq("menu_id", footer.id);
    await db.from("menu_items").insert(
      [
        { title: "About", url: "/pages/about" },
        { title: "FAQ", url: "/pages/faq" },
        { title: "Journal", url: "/blogs/news" },
        { title: "Contact", url: "/pages/contact" },
      ].map((item, position) => ({ menu_id: footer.id, ...item, position: position + 1 })),
    );
  }

  await applyHomepage(shopId, shop.industry, content, "");
  return { productIds, collectionIds };
}

function scheduleLaunchImages(shopId: string, content: SeedStoreContent, productIds: string[], collectionIds: Map<string, string>) {
  if (!hasXai()) return;
  setTimeout(() => {
    void fillLaunchImages(shopId, content, productIds, collectionIds).catch((error) => {
      console.error("[fillLaunchImages]", error instanceof Error ? error.message : error);
    });
  }, 0);
}

async function fillLaunchImages(shopId: string, content: SeedStoreContent, productIds: string[], collectionIds: Map<string, string>) {
  const heroSrc = await persistImage(shopId, content.hero_image_prompt, "hero", "16:9");
  await attachProductImages(shopId, content.products, productIds);
  await stampCollectionImages(shopId, collectionIds, productIds, content.products);
  if (heroSrc) await patchHeroImage(shopId, heroSrc);
}

async function patchHeroImage(shopId: string, src: string) {
  const themes = await listShopThemes(shopId);
  const main = themes.find((theme) => theme.role === "main") || themes[0];
  if (!main) return;
  await saveThemeSettings(shopId, main.id, {
    ...main.settings,
    sections: main.settings.sections.map((section) =>
      section.type === "hero" || section.id === "story" ? { ...section, image: src } : section,
    ),
  });
}

async function insertProduct(shopId: string, vendor: string, product: SeedProduct, locationId: string | undefined, index: number) {
  const db = supabaseAdmin();
  const handle = `${handleize(product.title)}${index ? `-${index}` : ""}`.slice(0, 80);
  try {
  const price = nairaToKobo(product.price);
  const compare = product.compare_at_price ? nairaToKobo(product.compare_at_price) : null;
  const { data: row, error } = await db
    .from("products")
    .insert({
      shop_id: shopId,
      title: product.title,
      handle,
      body_html: safeHtml(product.description_html),
      vendor,
      product_type: product.product_type,
      status: "active",
      tags: product.tags,
      published_at: new Date().toISOString(),
      seo_title: product.title,
      seo_description: String(product.description_html || "").replace(/<[^>]+>/g, "").slice(0, 160),
    })
    .select("id")
    .single();
  if (error || !row) {
    const existing = await db.from("products").select("id").eq("shop_id", shopId).eq("handle", handle).maybeSingle();
    if (existing.data?.id) return existing.data.id;
    console.error("[insertProduct]", error?.message || "no row", handle);
    return "";
  }
  await db.from("product_options").insert({ product_id: row.id, name: "Title", position: 1 });
  const { data: variant } = await db
    .from("product_variants")
    .insert({
      product_id: row.id,
      shop_id: shopId,
      title: "Default Title",
      sku: handle.replace(/-/g, "").toUpperCase().slice(0, 16),
      price,
      compare_at_price: compare,
    })
    .select("id, sku")
    .single();
  if (!variant) return row.id;
  const { data: item } = await db
    .from("inventory_items")
    .insert({ shop_id: shopId, variant_id: variant.id, sku: variant.sku, tracked: true, cost: Math.round(price * 0.45) })
    .select("id")
    .single();
  if (item && locationId) {
    await db.from("inventory_levels").insert({ inventory_item_id: item.id, location_id: locationId, available: product.inventory });
  }
  return row.id;
  } catch (error) {
    console.error("[insertProduct]", product.title, error instanceof Error ? error.message : error);
    return "";
  }
}

async function attachProductImages(shopId: string, products: SeedProduct[], productIds: string[]) {
  const limited = products.slice(0, 4);
  for (let i = 0; i < limited.length; i += 2) {
    await Promise.allSettled(
      limited.slice(i, i + 2).map(async (product, offset) => {
        const index = i + offset;
        const productId = productIds[index];
        if (!productId) return;
        const src = await persistImage(shopId, product.image_prompt, handleize(product.title) || `product-${index}`);
        if (!src) return;
        await supabaseAdmin().from("product_media").insert({ product_id: productId, src, alt: product.title, position: 1 });
      }),
    );
  }
}

async function stampCollectionImages(shopId: string, collectionIds: Map<string, string>, productIds: string[], products: SeedProduct[]) {
  const db = supabaseAdmin();
  for (const [index, product] of products.entries()) {
    const collectionId = collectionIds.get(handleize(product.collection));
    if (!collectionId || !productIds[index]) continue;
    const { data: media } = await db.from("product_media").select("src").eq("product_id", productIds[index]).limit(1).maybeSingle();
    if (!media?.src) continue;
    await db.from("collections").update({ image_src: media.src }).eq("id", collectionId).is("image_src", null);
  }
}

async function persistImage(shopId: string, prompt: string, slug: string, aspectRatio = "3:4") {
  try {
    const generated = await grokImage(prompt, 14000, aspectRatio);
    if (!generated) return "";
    if (generated.startsWith("http")) {
      const stored = await uploadRemote(shopId, slug, generated);
      return stored || generated;
    }
    const bytes = Buffer.from(generated, "base64");
    return uploadBytes(shopId, slug, bytes, "image/jpeg");
  } catch {
    return "";
  }
}

async function uploadRemote(shopId: string, slug: string, url: string) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return url;
    const bytes = Buffer.from(await res.arrayBuffer());
    return (await uploadBytes(shopId, slug, bytes, res.headers.get("content-type") || "image/jpeg", url)) || url;
  } catch {
    return url;
  }
}

async function uploadBytes(shopId: string, slug: string, bytes: Buffer, type: string, fallbackUrl = "") {
  const db = supabaseAdmin();
  const path = `${shopId}/${slug}.jpg`;
  try {
    await db.storage.createBucket("storefront", { public: true });
  } catch {
    /* bucket may already exist */
  }
  const { error } = await db.storage.from("storefront").upload(path, bytes, { contentType: type, upsert: true });
  if (error) return fallbackUrl;
  const { data } = db.storage.from("storefront").getPublicUrl(path);
  return data.publicUrl;
}

async function applyHomepage(shopId: string, industry: string | null | undefined, content: SeedStoreContent, heroSrc: string) {
  const themes = await listShopThemes(shopId);
  const wanted = suggestedPreset(industry);
  const match = themes.find((theme) => theme.preset === wanted) || themes.find((theme) => theme.role === "main") || themes[0];
  if (!match) return;
  if (match.role !== "main") await publishTheme(shopId, match.id);
  const preset = getThemePreset(match.preset);
  await saveThemeSettings(shopId, match.id, {
    ...preset.defaults,
    ...match.settings,
    announcement: { enabled: true, text: content.announcement },
    footer: { tagline: content.footer_tagline },
    testimonials: content.testimonials,
    sections: [
      {
        id: "hero",
        type: "hero",
        enabled: true,
        heading: content.hero_heading,
        body: content.hero_body,
        button_label: content.hero_button,
        button_link: "/collections/all",
        image: heroSrc,
      },
      { id: "featured_collection", type: "featured_collection", enabled: true, heading: content.featured_heading },
      { id: "collection_list", type: "collection_list", enabled: true, heading: "Shop by collection" },
      {
        id: "story",
        type: "image_with_text",
        enabled: true,
        heading: content.story_heading,
        body: content.story_body,
        image: heroSrc,
      },
      { id: "testimonials", type: "testimonials", enabled: true, heading: "From customers" },
      { id: "product_grid", type: "product_grid", enabled: true, heading: "All products" },
      { id: "journal", type: "journal", enabled: true, heading: "Journal" },
      {
        id: "newsletter",
        type: "newsletter",
        enabled: true,
        heading: content.newsletter_heading,
        body: content.newsletter_body,
      },
    ],
  });
}

function safeHtml(value: string) {
  return String(value || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+=/gi, " ");
}

function escapeText(value: string) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
