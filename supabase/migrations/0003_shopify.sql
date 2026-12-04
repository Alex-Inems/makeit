-- MAKEIT commerce: Shopify-equivalent structures (multi-tenant shop).
-- Money is integer minor units (kobo for NGN).
-- Safe to re-run: drops a previous partial apply, then recreates.

drop table if exists
  public.shop_settings,
  public.reports,
  public.automations,
  public.marketing_campaigns,
  public.transfer_line_items,
  public.transfers,
  public.purchase_order_line_items,
  public.purchase_orders,
  public.redirects,
  public.policies,
  public.app_installations,
  public.apps,
  public.pixels,
  public.notifications,
  public.webhooks,
  public.domains,
  public.tax_rates,
  public.shipping_rates,
  public.shipping_zones,
  public.market_regions,
  public.markets,
  public.metaobjects,
  public.metaobject_definitions,
  public.metafields,
  public.theme_assets,
  public.themes,
  public.files,
  public.menu_items,
  public.menus,
  public.articles,
  public.blogs,
  public.pages,
  public.gift_cards,
  public.discount_codes,
  public.discounts,
  public.checkout_line_items,
  public.checkouts,
  public.draft_order_line_items,
  public.draft_orders,
  public.refund_line_items,
  public.refunds,
  public.transactions,
  public.fulfillment_line_items,
  public.fulfillments,
  public.order_line_items,
  public.orders,
  public.customer_segments,
  public.customer_addresses,
  public.customers,
  public.inventory_levels,
  public.inventory_items,
  public.collection_products,
  public.collections,
  public.product_media,
  public.product_variants,
  public.product_option_values,
  public.product_options,
  public.products,
  public.locations,
  public.shop_staff,
  public.shops
cascade;

drop type if exists
  public.shop_plan,
  public.product_status,
  public.inventory_policy,
  public.inventory_tracking,
  public.weight_unit,
  public.collection_sort,
  public.order_financial,
  public.order_fulfillment,
  public.order_status,
  public.transaction_kind,
  public.transaction_status,
  public.discount_type,
  public.gift_card_status,
  public.theme_role,
  public.domain_type,
  public.market_status,
  public.webhook_topic,
  public.staff_role,
  public.purchase_order_status,
  public.transfer_status,
  public.campaign_status,
  public.checkout_status
cascade;

create type public.shop_plan as enum ('trial', 'basic', 'grow', 'advanced', 'plus');
create type public.product_status as enum ('active', 'draft', 'archived');
create type public.inventory_policy as enum ('deny', 'continue');
create type public.inventory_tracking as enum ('shopify', 'not_tracked');
create type public.weight_unit as enum ('kg', 'g', 'lb', 'oz');
create type public.collection_sort as enum ('manual', 'best-selling', 'alpha-asc', 'alpha-desc', 'price-asc', 'price-desc', 'created-desc', 'created-asc');
create type public.order_financial as enum ('pending', 'authorized', 'partially_paid', 'paid', 'partially_refunded', 'refunded', 'voided');
create type public.order_fulfillment as enum ('unfulfilled', 'partial', 'fulfilled', 'restocked');
create type public.order_status as enum ('open', 'archived', 'cancelled');
create type public.transaction_kind as enum ('authorization', 'capture', 'sale', 'void', 'refund');
create type public.transaction_status as enum ('pending', 'success', 'failure', 'error');
create type public.discount_type as enum ('percentage', 'fixed_amount', 'free_shipping', 'bxgy');
create type public.gift_card_status as enum ('active', 'disabled', 'expired');
create type public.theme_role as enum ('main', 'unpublished', 'demo', 'development');
create type public.domain_type as enum ('primary', 'redirect', 'alias');
create type public.market_status as enum ('active', 'draft');
create type public.webhook_topic as enum (
  'orders/create', 'orders/updated', 'orders/paid', 'orders/cancelled',
  'products/create', 'products/update', 'products/delete',
  'customers/create', 'customers/update', 'checkouts/create', 'app/uninstalled'
);
create type public.staff_role as enum ('owner', 'admin', 'staff', 'limited');
create type public.purchase_order_status as enum ('open', 'partial', 'received', 'cancelled');
create type public.transfer_status as enum ('pending', 'in_transit', 'received', 'cancelled');
create type public.campaign_status as enum ('draft', 'scheduled', 'active', 'completed', 'paused');
create type public.checkout_status as enum ('open', 'completed', 'expired');

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  myshopify_domain text not null unique,
  primary_domain text,
  email text not null,
  customer_email text,
  phone text,
  currency char(3) not null default 'NGN',
  money_format text not null default '₦{{amount}}',
  timezone text not null default 'Africa/Lagos',
  unit_system text not null default 'metric',
  weight_unit public.weight_unit not null default 'kg',
  country_code char(2) not null default 'NG',
  province_code text,
  address1 text,
  address2 text,
  city text,
  zip text,
  plan public.shop_plan not null default 'trial',
  iana_timezone text not null default 'Africa/Lagos',
  taxes_included boolean not null default false,
  tax_shipping boolean not null default false,
  county_taxes boolean not null default true,
  password_enabled boolean not null default false,
  password_message text,
  checkout_api_supported boolean not null default true,
  multi_location_enabled boolean not null default true,
  setup_required boolean not null default false,
  pre_launch_enabled boolean not null default false,
  enabled_presentment_currencies text[] not null default array['NGN'],
  brand_color text default '#008060',
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_staff (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  role public.staff_role not null default 'staff',
  locale text not null default 'en',
  phone text,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  unique (shop_id, email)
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  address1 text,
  address2 text,
  city text,
  zip text,
  province text,
  country_code char(2) not null default 'NG',
  phone text,
  active boolean not null default true,
  fulfills_online_orders boolean not null default true,
  legacy boolean not null default false,
  localized_country_name text,
  localized_province_name text,
  created_at timestamptz not null default now(),
  unique (shop_id, name)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null,
  handle text not null,
  body_html text,
  vendor text,
  product_type text,
  status public.product_status not null default 'draft',
  tags text[] not null default '{}',
  template_suffix text,
  published_at timestamptz,
  published_scope text not null default 'web',
  seo_title text,
  seo_description text,
  gift_card boolean not null default false,
  requires_selling_plan boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, handle)
);

create table public.product_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null,
  position integer not null default 1,
  unique (product_id, name)
);

create table public.product_option_values (
  id uuid primary key default gen_random_uuid(),
  option_id uuid not null references public.product_options (id) on delete cascade,
  value text not null,
  position integer not null default 1
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null default 'Default Title',
  sku text,
  barcode text,
  price integer not null default 0,
  compare_at_price integer,
  cost integer,
  position integer not null default 1,
  option1 text,
  option2 text,
  option3 text,
  taxable boolean not null default true,
  tax_code text,
  inventory_policy public.inventory_policy not null default 'deny',
  inventory_management public.inventory_tracking not null default 'shopify',
  fulfillment_service text not null default 'manual',
  grams integer not null default 0,
  weight numeric(12, 3) not null default 0,
  weight_unit public.weight_unit not null default 'kg',
  requires_shipping boolean not null default true,
  image_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  src text not null,
  alt text,
  position integer not null default 1,
  media_type text not null default 'image',
  width integer,
  height integer,
  created_at timestamptz not null default now()
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null,
  handle text not null,
  body_html text,
  sort_order public.collection_sort not null default 'manual',
  collection_type text not null default 'custom',
  published_at timestamptz,
  image_src text,
  seo_title text,
  seo_description text,
  disjunctive boolean not null default false,
  rules jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, handle)
);

create table public.collection_products (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  position integer not null default 1,
  unique (collection_id, product_id)
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade unique,
  sku text,
  tracked boolean not null default true,
  requires_shipping boolean not null default true,
  cost integer,
  country_code_of_origin char(2),
  province_code_of_origin text,
  harmonized_system_code text,
  created_at timestamptz not null default now()
);

create table public.inventory_levels (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null references public.inventory_items (id) on delete cascade,
  location_id uuid not null references public.locations (id) on delete cascade,
  available integer not null default 0,
  incoming integer not null default 0,
  committed integer not null default 0,
  unique (inventory_item_id, location_id)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  email text,
  phone text,
  first_name text,
  last_name text,
  accepts_marketing boolean not null default false,
  accepts_marketing_updated_at timestamptz,
  state text not null default 'enabled',
  note text,
  tags text[] not null default '{}',
  tax_exempt boolean not null default false,
  verified_email boolean not null default false,
  orders_count integer not null default 0,
  total_spent integer not null default 0,
  currency char(3) not null default 'NGN',
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, email)
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  first_name text,
  last_name text,
  company text,
  address1 text,
  address2 text,
  city text,
  province text,
  country_code char(2) not null default 'NG',
  zip text,
  phone text,
  default_address boolean not null default false
);

create table public.customer_segments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  query text,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  order_number integer not null,
  name text not null,
  email text,
  phone text,
  customer_id uuid references public.customers (id) on delete set null,
  financial_status public.order_financial not null default 'pending',
  fulfillment_status public.order_fulfillment not null default 'unfulfilled',
  status public.order_status not null default 'open',
  currency char(3) not null default 'NGN',
  subtotal_price integer not null default 0,
  total_discounts integer not null default 0,
  total_tax integer not null default 0,
  total_shipping integer not null default 0,
  total_price integer not null default 0,
  total_outstanding integer not null default 0,
  tags text[] not null default '{}',
  note text,
  note_attributes jsonb not null default '[]'::jsonb,
  source_name text not null default 'web',
  landing_site text,
  referring_site text,
  cancelled_at timestamptz,
  cancel_reason text,
  closed_at timestamptz,
  processed_at timestamptz,
  shipping_address jsonb,
  billing_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, order_number)
);

create table public.order_line_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  title text not null,
  variant_title text,
  sku text,
  vendor text,
  quantity integer not null default 1,
  price integer not null default 0,
  total_discount integer not null default 0,
  grams integer not null default 0,
  requires_shipping boolean not null default true,
  taxable boolean not null default true,
  fulfillment_status text,
  properties jsonb not null default '[]'::jsonb
);

create table public.fulfillments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  location_id uuid references public.locations (id) on delete set null,
  status text not null default 'success',
  tracking_company text,
  tracking_number text,
  tracking_url text,
  shipment_status text,
  notify_customer boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.fulfillment_line_items (
  id uuid primary key default gen_random_uuid(),
  fulfillment_id uuid not null references public.fulfillments (id) on delete cascade,
  line_item_id uuid not null references public.order_line_items (id) on delete cascade,
  quantity integer not null default 1
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  kind public.transaction_kind not null,
  status public.transaction_status not null default 'success',
  amount integer not null,
  currency char(3) not null default 'NGN',
  gateway text not null default 'manual',
  authorization_code text,
  error_code text,
  created_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  note text,
  restock boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.refund_line_items (
  id uuid primary key default gen_random_uuid(),
  refund_id uuid not null references public.refunds (id) on delete cascade,
  line_item_id uuid not null references public.order_line_items (id) on delete cascade,
  quantity integer not null,
  restock_type text not null default 'cancel'
);

create table public.draft_orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  customer_id uuid references public.customers (id) on delete set null,
  email text,
  note text,
  tags text[] not null default '{}',
  status text not null default 'open',
  invoice_sent_at timestamptz,
  subtotal_price integer not null default 0,
  total_tax integer not null default 0,
  total_price integer not null default 0,
  shipping_address jsonb,
  billing_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.draft_order_line_items (
  id uuid primary key default gen_random_uuid(),
  draft_order_id uuid not null references public.draft_orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  title text not null,
  quantity integer not null default 1,
  price integer not null default 0
);

create table public.checkouts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  token text not null unique,
  email text,
  phone text,
  customer_id uuid references public.customers (id) on delete set null,
  status public.checkout_status not null default 'open',
  abandoned_checkout_url text,
  completed_at timestamptz,
  shipping_address jsonb,
  billing_address jsonb,
  subtotal_price integer not null default 0,
  total_tax integer not null default 0,
  total_price integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.checkout_line_items (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid not null references public.checkouts (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  title text not null,
  quantity integer not null default 1,
  price integer not null default 0
);

create table public.discounts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null,
  value_type public.discount_type not null,
  value numeric(12, 2) not null default 0,
  target_type text not null default 'line_item',
  target_selection text not null default 'all',
  allocation_method text not null default 'across',
  customer_selection text not null default 'all',
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit integer,
  once_per_customer boolean not null default false,
  prerequisite_subtotal integer,
  created_at timestamptz not null default now()
);

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  discount_id uuid not null references public.discounts (id) on delete cascade,
  code text not null,
  usage_count integer not null default 0,
  unique (discount_id, code)
);

create table public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  initial_value integer not null,
  balance integer not null,
  currency char(3) not null default 'NGN',
  code_last_characters text,
  customer_id uuid references public.customers (id) on delete set null,
  status public.gift_card_status not null default 'active',
  expires_on date,
  note text,
  created_at timestamptz not null default now()
);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null,
  handle text not null,
  body_html text,
  published_at timestamptz,
  template_suffix text,
  created_at timestamptz not null default now(),
  unique (shop_id, handle)
);

create table public.blogs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null,
  handle text not null,
  commentable text not null default 'no',
  unique (shop_id, handle)
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  blog_id uuid not null references public.blogs (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null,
  handle text not null,
  author text,
  body_html text,
  summary_html text,
  tags text[] not null default '{}',
  image_src text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.menus (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  handle text not null,
  title text not null,
  unique (shop_id, handle)
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.menus (id) on delete cascade,
  parent_id uuid references public.menu_items (id) on delete cascade,
  title text not null,
  url text not null,
  type text not null default 'http',
  position integer not null default 1
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  filename text not null,
  url text not null,
  mime_type text,
  size_bytes integer,
  alt text,
  created_at timestamptz not null default now()
);

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  role public.theme_role not null default 'unpublished',
  previewable boolean not null default true,
  processing boolean not null default false,
  theme_store_id integer,
  created_at timestamptz not null default now()
);

create table public.theme_assets (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes (id) on delete cascade,
  key text not null,
  content text,
  content_type text,
  unique (theme_id, key)
);

create table public.metafields (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  namespace text not null,
  key text not null,
  value text not null,
  type text not null default 'single_line_text_field',
  owner_resource text not null,
  owner_id uuid not null,
  created_at timestamptz not null default now()
);

create table public.metaobject_definitions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  type text not null,
  field_definitions jsonb not null default '[]'::jsonb,
  unique (shop_id, type)
);

create table public.metaobjects (
  id uuid primary key default gen_random_uuid(),
  definition_id uuid not null references public.metaobject_definitions (id) on delete cascade,
  handle text not null,
  display_name text,
  fields jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.markets (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  handle text not null,
  status public.market_status not null default 'active',
  primary_market boolean not null default false,
  enabled boolean not null default true,
  currency char(3) not null default 'NGN',
  unique (shop_id, handle)
);

create table public.market_regions (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets (id) on delete cascade,
  country_code char(2) not null
);

create table public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  countries jsonb not null default '[]'::jsonb
);

create table public.shipping_rates (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.shipping_zones (id) on delete cascade,
  name text not null,
  price integer not null default 0,
  min_order_subtotal integer,
  max_order_subtotal integer,
  weight_low numeric(12, 3),
  weight_high numeric(12, 3)
);

create table public.tax_rates (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  country_code char(2) not null,
  province text,
  name text not null,
  rate numeric(8, 5) not null
);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  host text not null unique,
  ssl_enabled boolean not null default true,
  kind public.domain_type not null default 'alias'
);

create table public.webhooks (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  address text not null,
  topic public.webhook_topic not null,
  format text not null default 'json',
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  title text,
  body_html text,
  enabled boolean not null default true
);

create table public.pixels (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  runtime_context text not null default 'all',
  code text
);

create table public.apps (
  id uuid primary key default gen_random_uuid(),
  api_key text not null unique,
  title text not null,
  embedded boolean not null default true,
  app_store_url text
);

create table public.app_installations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  app_id uuid not null references public.apps (id) on delete cascade,
  access_token text,
  installed_at timestamptz not null default now(),
  unique (shop_id, app_id)
);

create table public.policies (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  handle text not null,
  title text not null,
  body text,
  unique (shop_id, handle)
);

create table public.redirects (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  path text not null,
  target text not null,
  unique (shop_id, path)
);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  supplier text,
  status public.purchase_order_status not null default 'open',
  destination_location_id uuid references public.locations (id) on delete set null,
  total_cost integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.purchase_order_line_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  quantity integer not null,
  cost integer not null default 0
);

create table public.transfers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  status public.transfer_status not null default 'pending',
  origin_location_id uuid references public.locations (id) on delete set null,
  destination_location_id uuid references public.locations (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.transfer_line_items (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references public.transfers (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  quantity integer not null
);

create table public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  status public.campaign_status not null default 'draft',
  channel text,
  budget integer,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.automations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  trigger text,
  enabled boolean not null default false,
  definition jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  category text,
  query jsonb not null default '{}'::jsonb
);

create table public.shop_settings (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  checkout jsonb not null default '{}'::jsonb,
  payments jsonb not null default '{}'::jsonb,
  customer_accounts jsonb not null default '{"type":"legacy"}'::jsonb,
  privacy jsonb not null default '{}'::jsonb,
  notifications jsonb not null default '{}'::jsonb,
  brand jsonb not null default '{}'::jsonb,
  gift_cards jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index products_shop_status_idx on public.products (shop_id, status);
create index variants_product_idx on public.product_variants (product_id);
create index orders_shop_created_idx on public.orders (shop_id, created_at desc);
create index customers_shop_idx on public.customers (shop_id);
create index checkouts_shop_status_idx on public.checkouts (shop_id, status);

alter table public.shops enable row level security;
alter table public.shop_staff enable row level security;
alter table public.locations enable row level security;
alter table public.products enable row level security;
alter table public.product_options enable row level security;
alter table public.product_option_values enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_media enable row level security;
alter table public.collections enable row level security;
alter table public.collection_products enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_levels enable row level security;
alter table public.customers enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.customer_segments enable row level security;
alter table public.orders enable row level security;
alter table public.order_line_items enable row level security;
alter table public.fulfillments enable row level security;
alter table public.fulfillment_line_items enable row level security;
alter table public.transactions enable row level security;
alter table public.refunds enable row level security;
alter table public.refund_line_items enable row level security;
alter table public.draft_orders enable row level security;
alter table public.draft_order_line_items enable row level security;
alter table public.checkouts enable row level security;
alter table public.checkout_line_items enable row level security;
alter table public.discounts enable row level security;
alter table public.discount_codes enable row level security;
alter table public.gift_cards enable row level security;
alter table public.pages enable row level security;
alter table public.blogs enable row level security;
alter table public.articles enable row level security;
alter table public.menus enable row level security;
alter table public.menu_items enable row level security;
alter table public.files enable row level security;
alter table public.themes enable row level security;
alter table public.theme_assets enable row level security;
alter table public.metafields enable row level security;
alter table public.metaobject_definitions enable row level security;
alter table public.metaobjects enable row level security;
alter table public.markets enable row level security;
alter table public.market_regions enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.shipping_rates enable row level security;
alter table public.tax_rates enable row level security;
alter table public.domains enable row level security;
alter table public.webhooks enable row level security;
alter table public.notifications enable row level security;
alter table public.pixels enable row level security;
alter table public.apps enable row level security;
alter table public.app_installations enable row level security;
alter table public.policies enable row level security;
alter table public.redirects enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_line_items enable row level security;
alter table public.transfers enable row level security;
alter table public.transfer_line_items enable row level security;
alter table public.marketing_campaigns enable row level security;
alter table public.automations enable row level security;
alter table public.reports enable row level security;
alter table public.shop_settings enable row level security;

-- Seed one store so admin and storefront have data.
insert into public.shops (name, myshopify_domain, primary_domain, email, customer_email, phone, city, country_code, address1)
values (
  'MAKEIT',
  'makeit.myshopify.test',
  'localhost:3000',
  'owner@makeit.test',
  'support@makeit.test',
  '+2348000000000',
  'Lagos',
  'NG',
  '12 Adeola Odeku Street'
);

insert into public.shop_staff (shop_id, email, first_name, last_name, role)
select id, 'owner@makeit.test', 'Ada', 'Okeke', 'owner' from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.locations (shop_id, name, address1, city, country_code, zip)
select id, 'Lagos warehouse', '12 Adeola Odeku Street', 'Lagos', 'NG', '101241' from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.shop_settings (shop_id, checkout, payments)
select id,
  '{"guest":true,"tipping":false,"marketing_consent":true}'::jsonb,
  '{"provider":"manual","test_mode":true,"supported":["card","transfer","opay"]}'::jsonb
from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.markets (shop_id, name, handle, primary_market, currency)
select id, 'Nigeria', 'ng', true, 'NGN' from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.market_regions (market_id, country_code)
select m.id, 'NG' from public.markets m join public.shops s on s.id = m.shop_id where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.shipping_zones (shop_id, name, countries)
select id, 'Nigeria', '[{"code":"NG","name":"Nigeria"}]'::jsonb from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.shipping_rates (zone_id, name, price, min_order_subtotal)
select z.id, 'Standard (2–5 days)', 250000, 0 from public.shipping_zones z
join public.shops s on s.id = z.shop_id where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.tax_rates (shop_id, country_code, name, rate)
select id, 'NG', 'VAT', 0.075 from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.themes (shop_id, name, role)
select id, 'Dawn (MAKEIT)', 'main' from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.pages (shop_id, title, handle, body_html, published_at)
select id, 'About', 'about', '<p>MAKEIT is a commerce platform for Nigerian businesses.</p>', now()
from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.pages (shop_id, title, handle, body_html, published_at)
select id, 'Contact', 'contact', '<p>Email support@makeit.test</p>', now()
from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.blogs (shop_id, title, handle)
select id, 'News', 'news' from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.articles (blog_id, shop_id, title, handle, author, body_html, published_at)
select b.id, b.shop_id, 'Welcome to MAKEIT', 'welcome', 'Ada Okeke', '<p>Your store is live.</p>', now()
from public.blogs b join public.shops s on s.id = b.shop_id where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.menus (shop_id, handle, title)
select id, 'main-menu', 'Main menu' from public.shops where myshopify_domain = 'makeit.myshopify.test';
insert into public.menus (shop_id, handle, title)
select id, 'footer', 'Footer' from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.menu_items (menu_id, title, url, position)
select m.id, 'Catalog', '/collections/all', 1 from public.menus m join public.shops s on s.id = m.shop_id where m.handle = 'main-menu' and s.myshopify_domain = 'makeit.myshopify.test';
insert into public.menu_items (menu_id, title, url, position)
select m.id, 'About', '/pages/about', 2 from public.menus m join public.shops s on s.id = m.shop_id where m.handle = 'main-menu' and s.myshopify_domain = 'makeit.myshopify.test';

insert into public.policies (shop_id, handle, title, body)
select shops.id, p.handle, p.title, p.body from public.shops
cross join (values
  ('privacy-policy', 'Privacy policy', 'We collect order and account data to fulfill purchases.'),
  ('refund-policy', 'Refund policy', 'Request a refund within 14 days of delivery.'),
  ('terms-of-service', 'Terms of service', 'Use of this store is subject to Nigerian law.'),
  ('shipping-policy', 'Shipping policy', 'We ship within Nigeria in 2–5 business days.')
) as p(handle, title, body)
where shops.myshopify_domain = 'makeit.myshopify.test';

insert into public.domains (shop_id, host, kind)
select id, 'makeit.myshopify.test', 'primary' from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.notifications (shop_id, name, title, body_html)
select shops.id, n.key, n.title, n.body from public.shops
cross join (values
  ('order_confirmation', 'Order confirmation', 'Thank you for your order {{name}}'),
  ('shipping_confirmation', 'Shipping confirmation', 'Your order {{name}} has shipped'),
  ('order_cancelled', 'Order cancelled', 'Order {{name}} was cancelled'),
  ('customer_account_welcome', 'Customer account welcome', 'Welcome to {{shop.name}}'),
  ('abandoned_checkout', 'Abandoned checkout', 'You left items in your cart'),
  ('gift_card_create', 'New gift card', 'Your gift card is ready')
) as n(key, title, body)
where shops.myshopify_domain = 'makeit.myshopify.test';

insert into public.apps (api_key, title, embedded)
values
  ('shopify-email', 'Email', true),
  ('shopify-flow', 'Flow', true),
  ('inbox', 'Inbox', true),
  ('shop', 'Shop', true);

insert into public.app_installations (shop_id, app_id)
select s.id, a.id from public.shops s cross join public.apps a
where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.reports (shop_id, name, category)
select shops.id, r.name, r.category from public.shops
cross join (values
  ('Total sales', 'finances'),
  ('Average order value', 'finances'),
  ('Sales by product', 'acquisition'),
  ('Sessions by referrer', 'acquisition'),
  ('Returning customer rate', 'customers'),
  ('Fulfillment time', 'operations')
) as r(name, category)
where shops.myshopify_domain = 'makeit.myshopify.test';

insert into public.customer_segments (shop_id, name, query)
select shops.id, seg.name, seg.query from public.shops
cross join (values
  ('Email subscribers', 'accepts_marketing = true'),
  ('Repeat customers', 'orders_count >= 2'),
  ('High spenders', 'total_spent >= 10000000')
) as seg(name, query)
where shops.myshopify_domain = 'makeit.myshopify.test';

-- Catalog seed
insert into public.products (shop_id, title, handle, body_html, vendor, product_type, status, tags, published_at)
select shops.id, p.title, p.handle, p.body, p.vendor, p.ptype, 'active', p.tags, now()
from public.shops
cross join (values
  ('Ankara day dress', 'ankara-day-dress', '<p>Ready-to-wear dress cut for Lagos heat.</p>', 'MAKEIT Studio', 'Apparel', array['apparel','women']),
  ('Shea butter 250ml', 'shea-butter-250ml', '<p>Unrefined shea from Northern Nigeria.</p>', 'MAKEIT Goods', 'Beauty', array['beauty']),
  ('Canvas tote', 'canvas-tote', '<p>Heavy canvas tote for market runs.</p>', 'MAKEIT Studio', 'Accessories', array['bags'])
) as p(title, handle, body, vendor, ptype, tags)
where shops.myshopify_domain = 'makeit.myshopify.test';

insert into public.product_options (product_id, name, position)
select p.id, 'Title', 1 from public.products p
join public.shops s on s.id = p.shop_id
where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.product_variants (product_id, shop_id, title, sku, price, compare_at_price, inventory_management)
select p.id, p.shop_id, 'Default Title', upper(replace(p.handle, '-', '')),
  case p.handle
    when 'ankara-day-dress' then 1850000
    when 'shea-butter-250ml' then 450000
    else 650000
  end,
  case p.handle when 'ankara-day-dress' then 2200000 else null end,
  'shopify'
from public.products p
join public.shops s on s.id = p.shop_id
where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.inventory_items (shop_id, variant_id, sku, tracked, cost)
select v.shop_id, v.id, v.sku, true, round(v.price * 0.45)
from public.product_variants v
join public.shops s on s.id = v.shop_id
where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.inventory_levels (inventory_item_id, location_id, available)
select i.id, l.id, 24
from public.inventory_items i
join public.locations l on l.shop_id = i.shop_id
join public.shops s on s.id = i.shop_id
where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.collections (shop_id, title, handle, body_html, published_at, sort_order)
select shops.id, c.title, c.handle, c.body, now(), 'manual'
from public.shops
cross join (values
  ('All products', 'all', '<p>Everything in the catalog.</p>'),
  ('Apparel', 'apparel', '<p>Clothing for everyday wear.</p>')
) as c(title, handle, body)
where shops.myshopify_domain = 'makeit.myshopify.test';

insert into public.collection_products (collection_id, product_id, position)
select c.id, p.id, 1
from public.collections c
join public.products p on p.shop_id = c.shop_id
join public.shops s on s.id = c.shop_id
where s.myshopify_domain = 'makeit.myshopify.test' and c.handle = 'all';

insert into public.collection_products (collection_id, product_id, position)
select c.id, p.id, 1
from public.collections c
join public.products p on p.shop_id = c.shop_id and p.product_type = 'Apparel'
join public.shops s on s.id = c.shop_id
where s.myshopify_domain = 'makeit.myshopify.test' and c.handle = 'apparel';

insert into public.customers (shop_id, email, first_name, last_name, accepts_marketing, verified_email, orders_count, total_spent)
select id, 'chioma@example.com', 'Chioma', 'Adeyemi', true, true, 1, 1850000
from public.shops where myshopify_domain = 'makeit.myshopify.test';

insert into public.customer_addresses (customer_id, first_name, last_name, address1, city, country_code, zip, default_address)
select c.id, 'Chioma', 'Adeyemi', '4 Admiralty Road', 'Lekki', 'NG', '106104', true
from public.customers c join public.shops s on s.id = c.shop_id
where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.orders (
  shop_id, order_number, name, email, customer_id, financial_status, fulfillment_status, status,
  subtotal_price, total_shipping, total_tax, total_price, total_outstanding, processed_at, shipping_address
)
select s.id, 1001, '#1001', 'chioma@example.com', c.id, 'paid', 'unfulfilled', 'open',
  1850000, 250000, 0, 2100000, 0, now(),
  '{"address1":"4 Admiralty Road","city":"Lekki","country":"NG"}'::jsonb
from public.shops s
join public.customers c on c.shop_id = s.id
where s.myshopify_domain = 'makeit.myshopify.test';

insert into public.order_line_items (order_id, variant_id, product_id, title, quantity, price, sku)
select o.id, v.id, p.id, p.title, 1, v.price, v.sku
from public.orders o
join public.products p on p.shop_id = o.shop_id and p.handle = 'ankara-day-dress'
join public.product_variants v on v.product_id = p.id;

insert into public.transactions (order_id, kind, status, amount, gateway)
select id, 'sale', 'success', total_price, 'manual' from public.orders;

insert into public.discounts (shop_id, title, value_type, value, starts_at)
select id, 'WELCOME10', 'percentage', 10, now() from public.shops where myshopify_domain = 'makeit.myshopify.test';
insert into public.discount_codes (discount_id, code)
select d.id, 'WELCOME10' from public.discounts d;
