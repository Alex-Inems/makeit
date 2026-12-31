export const resourceMap = {
  variants: {
    table: "product_variants",
    select: "id, title, sku, price, product_id, products(title)",
  },
  collections: {
    table: "collections",
    select: "id, title, handle, body_html, collection_type, published_at, updated_at, collection_products(id)",
  },
  customers: {
    table: "customers",
    select: "id, email, first_name, last_name, orders_count, total_spent, state, tags, accepts_marketing, created_at",
  },
  orders: {
    table: "orders",
    select:
      "id, name, email, financial_status, fulfillment_status, status, total_price, created_at, customer_id, bachs_charge_id, customers(first_name, last_name), order_line_items(title, quantity, price, product_id, variant_id)",
  },
  draft_orders: {
    table: "draft_orders",
    select: "id, name, email, status, total_price, created_at",
  },
  checkouts: {
    table: "checkouts",
    select: "id, token, email, status, total_price, updated_at, checkout_line_items(id, title, quantity)",
  },
  discounts: {
    table: "discounts",
    select: "id, title, value_type, value, starts_at, ends_at, discount_codes(code, usage_count)",
  },
  gift_cards: {
    table: "gift_cards",
    select: "id, initial_value, balance, status, code_last_characters, created_at",
  },
  pages: { table: "pages", select: "id, title, handle, published_at, created_at" },
  articles: { table: "articles", select: "id, title, handle, author, summary_html, body_html, image_src, published_at, tags" },
  menus: { table: "menus", select: "id, handle, title, menu_items(id, title, url, position)" },
  files: { table: "files", select: "id, filename, url, mime_type, size_bytes, created_at" },
  themes: { table: "themes", select: "id, name, role, preset, settings, previewable, created_at" },
  markets: { table: "markets", select: "id, name, handle, status, primary_market, currency, enabled" },
  locations: { table: "locations", select: "id, name, city, country_code, active, fulfills_online_orders" },
  purchase_orders: {
    table: "purchase_orders",
    select: "id, name, supplier, status, total_cost, created_at",
  },
  transfers: { table: "transfers", select: "id, name, status, created_at" },
  marketing_campaigns: {
    table: "marketing_campaigns",
    select: "id, name, status, channel, budget, starts_at, ends_at",
  },
  automations: { table: "automations", select: "id, name, trigger, enabled, definition, created_at" },
  reports: { table: "reports", select: "id, name, category" },
  domains: { table: "domains", select: "id, host, ssl_enabled, kind" },
  webhooks: { table: "webhooks", select: "id, address, topic, format, created_at" },
  notifications: { table: "notifications", select: "id, name, title, enabled" },
  pixels: { table: "pixels", select: "id, name, runtime_context" },
  apps: { table: "apps", select: "id, api_key, title, embedded" },
  policies: { table: "policies", select: "id, handle, title" },
  redirects: { table: "redirects", select: "id, path, target" },
  metafields: { table: "metafields", select: "id, namespace, key, type, owner_resource, value" },
  metaobject_definitions: {
    table: "metaobject_definitions",
    select: "id, name, type, field_definitions",
  },
  customer_segments: { table: "customer_segments", select: "id, name, query, created_at" },
  shipping_zones: { table: "shipping_zones", select: "id, name, countries, shipping_rates(id, name, price)" },
  tax_rates: { table: "tax_rates", select: "id, country_code, name, rate, province" },
  shop_staff: { table: "shop_staff", select: "id, email, first_name, last_name, role, last_login_at" },
} as const;

export type ResourceKey = keyof typeof resourceMap;
