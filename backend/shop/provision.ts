import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { restPost } from "@/lib/supabase/rest";
import { linkAccountShop } from "@/lib/auth/store";
import { provisionShopThemes } from "@/lib/themes/install";
import { defaultStorePolicies } from "./policies";
import { shopDomainColumn } from "./domain-column";
import { storeHostname } from "./url";
import { handleize } from "./handle";
import { sanitizeHex } from "@/lib/storefront/theme";
import { normalizeShopRow } from "./domain-column";

export async function finishShopExtras(input: {
  shopId: string;
  name: string;
  email: string;
  city?: string | null;
  country: string;
  currency: string;
  phone?: string | null;
  industry?: string | null;
  description?: string | null;
}) {
  const db = supabaseAdmin();
  const { shopId, name, email, city, country, currency, phone, industry, description } = input;
  try {
    const { data: market } = await db
      .from("markets")
      .insert({
        shop_id: shopId,
        name: country === "NG" ? "Nigeria" : "Primary",
        handle: country.toLowerCase(),
        primary_market: true,
        currency,
      })
      .select("id")
      .single();
    if (market) await db.from("market_regions").insert({ market_id: market.id, country_code: country });

    const { data: zone } = await db
      .from("shipping_zones")
      .insert({ shop_id: shopId, name: "Domestic", countries: [{ code: country }] })
      .select("id")
      .single();
    if (zone) await db.from("shipping_rates").insert({ zone_id: zone.id, name: "Standard", price: 0 });

    await db.from("tax_rates").insert({ shop_id: shopId, country_code: country, name: "VAT", rate: 0 });

    try {
      await provisionShopThemes(shopId, industry);
    } catch {
      await db.from("themes").insert({ shop_id: shopId, name: "Studio", role: "main" });
    }

    const about = description?.trim() || `${name} is open for orders.`;
    await Promise.all([
      db.from("pages").insert([
        { shop_id: shopId, title: "About", handle: "about", body_html: `<p>${about}</p>`, published_at: new Date().toISOString() },
        { shop_id: shopId, title: "Contact", handle: "contact", body_html: `<p>${email}</p>`, published_at: new Date().toISOString() },
      ]),
      db.from("blogs").insert({ shop_id: shopId, title: "News", handle: "news" }),
      db.from("policies").insert(
        defaultStorePolicies({ name, email, city: city || undefined, phone: phone || undefined }).map((policy) => ({
          shop_id: shopId,
          ...policy,
        })),
      ),
      db.from("notifications").insert(
        [
          ["order_confirmation", "Order confirmation"],
          ["shipping_confirmation", "Shipping confirmation"],
          ["customer_account_welcome", "Customer account welcome"],
          ["merchant_new_order", "New order"],
          ["digital_ready", "Digital downloads ready"],
        ].map(([notifName, title]) => ({ shop_id: shopId, name: notifName, title, body_html: title, enabled: true })),
      ),
    ]);

    const { data: menu } = await db
      .from("menus")
      .insert({ shop_id: shopId, handle: "main-menu", title: "Main menu" })
      .select("id")
      .single();
    if (menu) {
      await db.from("menu_items").insert([
        { menu_id: menu.id, title: "Catalog", url: "/collections/all", position: 1 },
        { menu_id: menu.id, title: "About", url: "/pages/about", position: 2 },
      ]);
    }
    await db.from("menus").insert({ shop_id: shopId, handle: "footer", title: "Footer" });
  } catch (error) {
    console.error("[provision] finish extras", error);
  }
}

function settingsPayload(input: {
  phone?: string | null;
  policiesConsent?: boolean;
  brand_color?: string | null;
  industry?: string;
  tagline?: string | null;
  description?: string | null;
  sellMode: "digital" | "store";
}) {
  return {
    checkout: { guest: true, tipping: false, marketing_consent: true },
    payments: {
      provider: "bachs",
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
      sell_mode: input.sellMode,
    },
    brand: {
      industry: input.industry || "",
      tagline: input.tagline || "",
      description: input.description || "",
      banner_url: "",
      video_url: "",
      video_poster_url: "",
      cta_label: input.sellMode === "digital" ? "See downloads" : "Shop products",
      cta_url: "#products",
      hero_style: "classic",
      whatsapp: input.phone || "",
      sell_mode: input.sellMode,
    },
  };
}

function duplicateWrite(error: { message?: string } | null) {
  return Boolean(error && /duplicate|23505|already exists/i.test(error.message || ""));
}

async function insertShopRow(table: string, row: Record<string, unknown>) {
  const { error } = await supabaseAdmin().from(table).insert(row);
  if (error && !duplicateWrite(error)) throw new Error(error.message);
}

/** Bootstrap rows that can finish after cookies are set. */
export async function finishShopCritical(input: {
  shopId: string;
  accountId: string;
  email: string;
  firstName?: string | null;
  city?: string | null;
  country: string;
  phone?: string | null;
  policiesConsent?: boolean;
  brand_color?: string | null;
  industry?: string;
  tagline?: string | null;
  description?: string | null;
  sellMode: "digital" | "store";
  uniqueDomain: string;
}) {
  const db = supabaseAdmin();
  const settings = settingsPayload(input);
  try {
    const [{ data: existingSettings }, { data: existingLocation }] = await Promise.all([
      db.from("shop_settings").select("shop_id").eq("shop_id", input.shopId).maybeSingle(),
      db.from("locations").select("id").eq("shop_id", input.shopId).limit(1).maybeSingle(),
    ]);
    await Promise.all([
      insertShopRow("shop_staff", {
        shop_id: input.shopId,
        email: input.email,
        first_name: input.firstName || "Owner",
        role: "owner",
      }),
      linkAccountShop(input.accountId, input.shopId),
      existingLocation
        ? Promise.resolve()
        : insertShopRow("locations", {
            shop_id: input.shopId,
            name: "Shop location",
            city: input.city || null,
            country_code: input.country,
            fulfills_online_orders: true,
          }),
      existingSettings
        ? Promise.resolve()
        : db
            .from("shop_settings")
            .insert({ shop_id: input.shopId, ...settings })
            .then(async (res) => {
              if (res.error && duplicateWrite(res.error)) return;
              if (res.error && /onboarding|schema cache|does not exist/i.test(res.error.message)) {
                const { onboarding: _drop, ...rest } = settings;
                await insertShopRow("shop_settings", { shop_id: input.shopId, ...rest });
                return;
              }
              if (res.error) throw new Error(res.error.message);
            }),
      insertShopRow("domains", { shop_id: input.shopId, host: input.uniqueDomain, kind: "primary" }),
      insertShopRow("collections", {
        shop_id: input.shopId,
        title: "All products",
        handle: "all",
        body_html: "",
        published_at: new Date().toISOString(),
      }),
      insertShopRow("collections", {
        shop_id: input.shopId,
        title: "General",
        handle: "general",
        body_html: "",
        published_at: new Date().toISOString(),
      }),
    ]);
  } catch (error) {
    console.error("[provision] finish critical", error);
    throw error;
  }
}

export type ProvisionResult = {
  id: string;
  name: string;
  shop_domain: string;
  accountId: string;
  _extras: Parameters<typeof finishShopExtras>[0];
  _critical?: Parameters<typeof finishShopCritical>[0];
};

let provisionRpcAvailable: boolean | null = null;

/**
 * Fast path: one parallel wave (account + shop). Children + extras deferred.
 * Prefers SQL RPC when migration 0015 is applied (true single round trip).
 */
export async function provisionShopFast(input: {
  accountId: string;
  shopId?: string;
  passwordHash: string;
  email: string;
  firstName?: string | null;
  phone?: string | null;
  emailVerifiedAt?: string | null;
  name: string;
  city?: string;
  currency?: string;
  country_code?: string;
  industry?: string;
  sell_mode?: "digital" | "store";
  host?: string | null;
  policiesConsent?: boolean;
  brand_color?: string | null;
  tagline?: string | null;
  description?: string | null;
}): Promise<ProvisionResult> {
  const db = supabaseAdmin();
  const handle = handleize(input.name);
  const email = input.email.trim().toLowerCase();
  const currency = (input.currency || "NGN").toUpperCase().slice(0, 3);
  const country = (input.country_code || "NG").toUpperCase().slice(0, 2);
  const phone = input.phone?.trim() || null;
  const sellMode = input.sell_mode === "digital" ? "digital" : "store";
  const shopId = input.shopId || randomUUID();
  const accountId = input.accountId;
  let uniqueDomain = storeHostname(handle, undefined, input.host);

  // Opt-in: set MAKEIT_PROVISION_RPC=1 after applying migration 0015.
  if (provisionRpcAvailable !== false && process.env.MAKEIT_PROVISION_RPC === "1") {
    const rpc = await db.rpc("provision_shop_critical", {
      p_account_id: accountId,
      p_email: email,
      p_password_hash: input.passwordHash,
      p_first_name: input.firstName,
      p_phone: phone,
      p_email_verified_at: input.emailVerifiedAt,
      p_shop_id: shopId,
      p_shop_name: input.name.trim(),
      p_shop_domain: uniqueDomain,
      p_city: input.city || null,
      p_currency: currency,
      p_country_code: country,
      p_brand_color: sanitizeHex(input.brand_color),
      p_industry: input.industry || null,
      p_tagline: input.tagline || null,
      p_description: input.description || null,
      p_sell_mode: sellMode,
      p_policies_consent: Boolean(input.policiesConsent),
    });

    if (!rpc.error && rpc.data) {
      provisionRpcAvailable = true;
      const payload = rpc.data as { shop?: Record<string, unknown>; account_id?: string };
      const shop = normalizeShopRow(payload.shop || { id: shopId, name: input.name.trim(), shop_domain: uniqueDomain }) as {
        id: string;
        name: string;
        shop_domain: string;
      };
      uniqueDomain = shop.shop_domain || uniqueDomain;
      return {
        id: shop.id,
        name: shop.name,
        shop_domain: uniqueDomain,
        accountId,
        _extras: {
          shopId: shop.id,
          name: input.name.trim(),
          email,
          city: input.city || null,
          country,
          currency,
          phone,
          industry: input.industry || null,
          description: input.description || null,
        },
      };
    }

    if (rpc.error && /could not find the function|PGRST202|404/i.test(rpc.error.message)) {
      provisionRpcAvailable = false;
    } else if (rpc.error && /already exists|duplicate|23505/i.test(rpc.error.message)) {
      throw new Error("An account with that email already exists");
    } else if (rpc.error && provisionRpcAvailable === true) {
      throw new Error(rpc.error.message);
    } else {
      provisionRpcAvailable = false;
    }
  }

  // Fallback: raw parallel REST inserts — avoids supabase-js overhead on the hot path.
  const domainCol = await shopDomainColumn();

  const accountRow: Record<string, unknown> = {
    id: accountId,
    email,
    password_hash: input.passwordHash,
    first_name: input.firstName,
    phone,
  };
  if (input.emailVerifiedAt !== undefined) accountRow.email_verified_at = input.emailVerifiedAt;

  const shopRow: Record<string, unknown> = {
    id: shopId,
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
  };

  let [accountRes, shopRes] = await Promise.all([restPost("accounts", accountRow), restPost("shops", shopRow)]);

  if (!accountRes.ok && /email_verified_at|schema cache|does not exist/i.test(accountRes.body)) {
    delete accountRow.email_verified_at;
    accountRes = await restPost("accounts", accountRow);
  }

  if (!accountRes.ok) {
    if (/23505|duplicate|already exists/i.test(accountRes.body)) {
      throw new Error("An account with that email already exists");
    }
    throw new Error(accountRes.body || "Could not create account");
  }

  if (!shopRes.ok) {
    uniqueDomain = storeHostname(handle, Date.now().toString(36).slice(-4), input.host);
    shopRow[domainCol] = uniqueDomain;
    shopRow.primary_domain = uniqueDomain;
    shopRes = await restPost("shops", shopRow);
    if (!shopRes.ok) throw new Error(shopRes.body || "Could not create shop");
  }

  return {
    id: shopId,
    name: input.name.trim(),
    shop_domain: uniqueDomain,
    accountId,
    _extras: {
      shopId,
      name: input.name.trim(),
      email,
      city: input.city || null,
      country,
      currency,
      phone,
      industry: input.industry || null,
      description: input.description || null,
    },
    _critical: {
      shopId,
      accountId,
      email,
      firstName: input.firstName,
      city: input.city || null,
      country,
      phone,
      policiesConsent: input.policiesConsent,
      brand_color: input.brand_color,
      industry: input.industry,
      tagline: input.tagline,
      description: input.description,
      sellMode,
      uniqueDomain,
    },
  };
}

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
  deferExtras?: boolean;
}) {
  const db = supabaseAdmin();
  const handle = handleize(input.name);
  const email = input.email?.trim() || `owner@${handle}.test`;
  const currency = (input.currency || "NGN").toUpperCase().slice(0, 3);
  const country = (input.country_code || "NG").toUpperCase().slice(0, 2);
  const phone = input.phone?.trim() || null;
  const sellMode = input.sell_mode === "digital" ? "digital" : "store";

  const domainCol = await shopDomainColumn();
  let uniqueDomain = storeHostname(handle, undefined, input.host);
  let shopInsert = await db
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

  if (shopInsert.error) {
    uniqueDomain = storeHostname(handle, Date.now().toString(36).slice(-4), input.host);
    shopInsert = await db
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
  }
  if (shopInsert.error || !shopInsert.data) throw new Error(shopInsert.error?.message || "Could not create shop");
  const shop = shopInsert.data;

  await Promise.all([
    db.from("shop_staff").insert({ shop_id: shop.id, email, first_name: input.firstName || "Owner", role: "owner" }),
    input.accountId ? linkAccountShop(input.accountId, shop.id) : Promise.resolve(),
    db.from("locations").insert({
      shop_id: shop.id,
      name: "Shop location",
      city: input.city || null,
      country_code: country,
      fulfills_online_orders: true,
    }),
    db.from("shop_settings").insert({
      shop_id: shop.id,
      ...settingsPayload({
        phone,
        policiesConsent: input.policiesConsent,
        brand_color: input.brand_color,
        industry: input.industry,
        tagline: input.tagline,
        description: input.description,
        sellMode,
      }),
    }),
    db.from("domains").insert({ shop_id: shop.id, host: uniqueDomain, kind: "primary" }),
    db.from("collections").insert([
      {
        shop_id: shop.id,
        title: "All products",
        handle: "all",
        body_html: "",
        published_at: new Date().toISOString(),
      },
      {
        shop_id: shop.id,
        title: "General",
        handle: "general",
        body_html: "",
        published_at: new Date().toISOString(),
      },
    ]),
  ]);

  const extras = {
    shopId: shop.id,
    name: input.name.trim(),
    email,
    city: input.city || null,
    country,
    currency,
    phone,
    industry: input.industry || null,
    description: input.description || null,
  };

  if (input.deferExtras === false) {
    await finishShopExtras(extras);
  }

  return Object.assign(normalizeShopRow(shop) as typeof shop & { shop_domain: string }, {
    _extras: extras,
  });
}
