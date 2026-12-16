import { supabaseAdmin } from "@/lib/supabase/admin";
import { linkAccountShop } from "@/lib/auth/store";
import { provisionShopThemes } from "@/lib/themes/install";
import { defaultStorePolicies } from "./policies";
import { shopDomainColumn } from "./domain-column";
import { storeHostname } from "./url";
import { handleize } from "./handle";
import { sanitizeHex } from "@/lib/storefront/theme";
import { normalizeShopRow } from "./domain-column";

export async function provisionShop(input: {
  name: string;
  email?: string;
  city?: string;
  currency?: string;
  country_code?: string;
  industry?: string;
  sell_mode?: "digital" | "store";
  accountId?: string;
  firstName?: string | null;
  host?: string | null;
  phone?: string | null;
  tagline?: string | null;
  description?: string | null;
  policiesConsent?: boolean;
  brand_color?: string | null;
}) {
  const db = supabaseAdmin();
  const handle = handleize(input.name);
  const domain = storeHostname(handle, undefined, input.host);
  const email = input.email?.trim() || `owner@${handle}.test`;
  const currency = (input.currency || "NGN").toUpperCase().slice(0, 3);
  const country = (input.country_code || "NG").toUpperCase().slice(0, 2);
  const phone = input.phone?.trim() || null;

  const domainCol = await shopDomainColumn();
  const { data: existing } = await db.from("shops").select("id").eq(domainCol, domain).maybeSingle();
  const uniqueDomain = existing ? storeHostname(handle, Date.now().toString().slice(-4), input.host) : domain;

  const { data: shop, error } = await db
    .from("shops")
    .insert({
      name: input.name.trim(),
      [domainCol]: uniqueDomain,
      primary_domain: uniqueDomain,
      email,
      customer_email: email,
      currency,
      country_code: country,
      city: input.city || null,
      timezone: "Africa/Lagos",
      iana_timezone: "Africa/Lagos",
      plan: "trial",
      brand_color: sanitizeHex(input.brand_color),
      phone,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await db.from("shop_staff").insert({ shop_id: shop.id, email, first_name: input.firstName || "Owner", role: "owner" });
  if (input.accountId) {
    await linkAccountShop(input.accountId, shop.id);
  }
  await db.from("locations").insert({
    shop_id: shop.id,
    name: "Shop location",
    city: input.city || null,
    country_code: country,
    fulfills_online_orders: true,
  });
  await db.from("shop_settings").insert({
    shop_id: shop.id,
    checkout: { guest: true, tipping: false, marketing_consent: true },
    payments: {
      provider: "paystack",
      test_mode: true,
      supported: ["card", "opay", "transfer", "cash"],
      bank_name: "",
      account_name: "",
      account_number: "",
      bank_note:
        "Send from any bank, OPay, Palmpay, Moniepoint, or Kuda. Use your order number as the transfer reference.",
      settlement_bank_code: "",
      paystack_subaccount_code: "",
      paystack_public_key: "",
      paystack_secret_key: "",
      payment_link: "",
    },
    privacy: {
      policies_consent: Boolean(input.policiesConsent),
      policies_consented_at: input.policiesConsent ? new Date().toISOString() : null,
    },
    notifications: { inbox: [] },
    customer_accounts: { type: "optional" },
    onboarding: {
      started: true,
      complete: false,
      color_set: Boolean(input.brand_color),
      look_set: false,
      sell_mode: input.sell_mode === "digital" ? "digital" : "store",
    },
    brand: {
      industry: input.industry || "",
      tagline: input.tagline || "",
      description: input.description || "",
      banner_url: "",
      video_url: "",
      video_poster_url: "",
      cta_label: input.sell_mode === "digital" ? "See downloads" : "Shop products",
      cta_url: "#products",
      hero_style: "classic",
      whatsapp: phone || "",
      sell_mode: input.sell_mode === "digital" ? "digital" : "store",
    },
  });
  const { data: market } = await db
    .from("markets")
    .insert({ shop_id: shop.id, name: country === "NG" ? "Nigeria" : "Primary", handle: country.toLowerCase(), primary_market: true, currency })
    .select("id")
    .single();
  if (market) await db.from("market_regions").insert({ market_id: market.id, country_code: country });
  const { data: zone } = await db.from("shipping_zones").insert({ shop_id: shop.id, name: "Domestic", countries: [{ code: country }] }).select("id").single();
  if (zone) await db.from("shipping_rates").insert({ zone_id: zone.id, name: "Standard", price: 0 });
  // Default VAT off — merchants opt in under Taxes. Auto 7.5% made small orders look inflated.
  await db.from("tax_rates").insert({ shop_id: shop.id, country_code: country, name: "VAT", rate: 0 });
  try {
    await provisionShopThemes(shop.id, input.industry);
  } catch {
    await db.from("themes").insert({ shop_id: shop.id, name: "Studio", role: "main" });
  }
  const about = input.description?.trim() || `${input.name.trim()} is open for orders.`;
  await db.from("pages").insert([
    { shop_id: shop.id, title: "About", handle: "about", body_html: `<p>${about}</p>`, published_at: new Date().toISOString() },
    { shop_id: shop.id, title: "Contact", handle: "contact", body_html: `<p>${email}</p>`, published_at: new Date().toISOString() },
  ]);
  await db.from("blogs").insert({ shop_id: shop.id, title: "News", handle: "news" });
  const { data: menu } = await db.from("menus").insert({ shop_id: shop.id, handle: "main-menu", title: "Main menu" }).select("id").single();
  if (menu) {
    await db.from("menu_items").insert([
      { menu_id: menu.id, title: "Catalog", url: "/collections/all", position: 1 },
      { menu_id: menu.id, title: "About", url: "/pages/about", position: 2 },
    ]);
  }
  await db.from("menus").insert({ shop_id: shop.id, handle: "footer", title: "Footer" });
  await db.from("policies").insert(
    defaultStorePolicies({ name: input.name.trim(), email, city: input.city, phone }).map((policy) => ({
      shop_id: shop.id,
      ...policy,
    })),
  );
  await db.from("domains").insert({ shop_id: shop.id, host: uniqueDomain, kind: "primary" });
  await db.from("collections").insert({
    shop_id: shop.id,
    title: "All products",
    handle: "all",
    body_html: "",
    published_at: new Date().toISOString(),
  });
  await db.from("notifications").insert(
    [
      ["order_confirmation", "Order confirmation"],
      ["shipping_confirmation", "Shipping confirmation"],
      ["customer_account_welcome", "Customer account welcome"],
      ["merchant_new_order", "New order"],
    ].map(([name, title]) => ({ shop_id: shop.id, name, title, body_html: title, enabled: true })),
  );

  return normalizeShopRow(shop) as typeof shop & { shop_domain: string };
}
