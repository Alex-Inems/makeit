-- Bachs Connect marketplace: seller accounts, checkout IDs, webhook log, payouts.
-- Safe to re-run.

do $$
begin
  if to_regclass('public.shops') is null then
    raise exception 'public.shops is missing. Apply earlier commerce migrations first.';
  end if;
end $$;

alter table public.shops
  add column if not exists bachs_account_id text,
  add column if not exists bachs_payout_destination_status text not null default '',
  add column if not exists bachs_payout_schedule_set boolean not null default false,
  add column if not exists bachs_account_idempotency_key text;

create unique index if not exists shops_bachs_account_id_uidx
  on public.shops (bachs_account_id)
  where bachs_account_id is not null and bachs_account_id <> '';

alter table public.orders
  add column if not exists bachs_checkout_id text,
  add column if not exists bachs_charge_id text,
  add column if not exists bachs_reference text,
  add column if not exists bachs_destination_amount integer,
  add column if not exists bachs_checkout_idempotency_key text;

create index if not exists orders_bachs_checkout_id_idx
  on public.orders (bachs_checkout_id)
  where bachs_checkout_id is not null;

create index if not exists orders_bachs_charge_id_idx
  on public.orders (bachs_charge_id)
  where bachs_charge_id is not null;

alter table public.shop_balance_entries
  add column if not exists bachs_transfer_id text,
  add column if not exists bachs_charge_id text,
  add column if not exists payout_status text not null default '';

create table if not exists public.bachs_webhook_events (
  id text primary key,
  event_type text not null,
  account_id text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  status text not null default 'received' check (status in ('received', 'processed', 'failed')),
  error text
);

create index if not exists bachs_webhook_events_status_idx
  on public.bachs_webhook_events (status, created_at);

alter table public.bachs_webhook_events enable row level security;

create table if not exists public.bachs_payouts (
  id text primary key,
  shop_id uuid not null references public.shops (id) on delete cascade,
  account_id text not null,
  status text not null default 'pending',
  amount text,
  currency text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bachs_payouts_shop_idx
  on public.bachs_payouts (shop_id, created_at desc);

alter table public.bachs_payouts enable row level security;

create table if not exists public.bachs_idempotency_keys (
  operation text not null,
  resource_id text not null,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  primary key (operation, resource_id)
);

alter table public.bachs_idempotency_keys enable row level security;

comment on table public.bachs_webhook_events is
  'Durable Bachs webhook log. Event id uniqueness prevents duplicate fulfilment.';

create or replace function public.provision_shop_critical(
  p_account_id uuid,
  p_email text,
  p_password_hash text,
  p_first_name text,
  p_phone text,
  p_email_verified_at timestamptz,
  p_shop_id uuid,
  p_shop_name text,
  p_shop_domain text,
  p_city text,
  p_currency text,
  p_country_code text,
  p_brand_color text,
  p_industry text,
  p_tagline text,
  p_description text,
  p_sell_mode text,
  p_policies_consent boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop public.shops%rowtype;
  v_domain text := lower(trim(p_shop_domain));
  v_email text := lower(trim(p_email));
  v_mode text := case when p_sell_mode = 'digital' then 'digital' else 'store' end;
begin
  insert into public.accounts (id, email, password_hash, first_name, phone, email_verified_at)
  values (p_account_id, v_email, p_password_hash, p_first_name, p_phone, p_email_verified_at);

  begin
    insert into public.shops (
      id, name, shop_domain, primary_domain, email, customer_email, currency, country_code,
      city, timezone, iana_timezone, plan, brand_color, phone
    ) values (
      p_shop_id, trim(p_shop_name), v_domain, v_domain, v_email, v_email,
      upper(left(coalesce(p_currency, 'NGN'), 3)), upper(left(coalesce(p_country_code, 'NG'), 2)),
      nullif(p_city, ''), 'Africa/Lagos', 'Africa/Lagos', 'trial', p_brand_color, p_phone
    )
    returning * into v_shop;
  exception
    when unique_violation then
      v_domain := regexp_replace(v_domain, '\.', '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4) || '.', 1, 1);
      insert into public.shops (
        id, name, shop_domain, primary_domain, email, customer_email, currency, country_code,
        city, timezone, iana_timezone, plan, brand_color, phone
      ) values (
        p_shop_id, trim(p_shop_name), v_domain, v_domain, v_email, v_email,
        upper(left(coalesce(p_currency, 'NGN'), 3)), upper(left(coalesce(p_country_code, 'NG'), 2)),
        nullif(p_city, ''), 'Africa/Lagos', 'Africa/Lagos', 'trial', p_brand_color, p_phone
      )
      returning * into v_shop;
  end;

  insert into public.account_shops (account_id, shop_id, role)
  values (p_account_id, p_shop_id, 'owner');

  insert into public.shop_staff (shop_id, email, first_name, role)
  values (p_shop_id, v_email, coalesce(nullif(p_first_name, ''), 'Owner'), 'owner');

  insert into public.locations (shop_id, name, city, country_code, fulfills_online_orders)
  values (p_shop_id, 'Shop location', nullif(p_city, ''), upper(left(coalesce(p_country_code, 'NG'), 2)), true);

  insert into public.shop_settings (shop_id, checkout, payments, privacy, notifications, customer_accounts, brand, onboarding)
  values (
    p_shop_id,
    '{"guest":true,"tipping":false,"marketing_consent":true}'::jsonb,
    jsonb_build_object(
      'provider', 'bachs',
      'test_mode', true,
      'supported', jsonb_build_array('card', 'opay', 'transfer', 'cash'),
      'bank_name', '',
      'account_name', '',
      'account_number', '',
      'bank_note', 'Send from any bank, OPay, Palmpay, Moniepoint, or Kuda. Use your order number as the transfer reference.',
      'settlement_bank_code', '',
      'paystack_subaccount_code', '',
      'paystack_public_key', '',
      'paystack_secret_key', '',
      'payment_link', '',
      'bachs_account_id', '',
      'bachs_payout_destination_status', ''
    ),
    jsonb_build_object(
      'policies_consent', coalesce(p_policies_consent, false),
      'policies_consented_at', case when coalesce(p_policies_consent, false) then now() else null end
    ),
    '{"inbox":[]}'::jsonb,
    '{"type":"optional"}'::jsonb,
    jsonb_build_object(
      'industry', coalesce(p_industry, ''),
      'tagline', coalesce(p_tagline, ''),
      'description', coalesce(p_description, ''),
      'banner_url', '',
      'video_url', '',
      'video_poster_url', '',
      'cta_label', case when v_mode = 'digital' then 'See downloads' else 'Shop products' end,
      'cta_url', '#products',
      'hero_style', 'classic',
      'whatsapp', coalesce(p_phone, ''),
      'sell_mode', v_mode
    ),
    jsonb_build_object(
      'started', true,
      'complete', false,
      'color_set', p_brand_color is not null and length(trim(p_brand_color)) > 0,
      'look_set', false,
      'sell_mode', v_mode
    )
  );

  insert into public.domains (shop_id, host, kind)
  values (p_shop_id, v_domain, 'primary');

  insert into public.collections (shop_id, title, handle, body_html, published_at)
  values (p_shop_id, 'All products', 'all', '', now());

  return jsonb_build_object(
    'account_id', p_account_id,
    'shop', to_jsonb(v_shop)
  );
exception
  when unique_violation then
    raise exception 'An account with that email already exists' using errcode = '23505';
end;
$$;
