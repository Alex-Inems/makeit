-- Single-round-trip critical shop provision (account + shop + bootstrap rows).
-- Safe to re-run. Called via supabase.rpc('provision_shop_critical', ...).

alter table public.shop_settings
  add column if not exists onboarding jsonb not null default '{}'::jsonb;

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
      'provider', 'paystack',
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
      'payment_link', ''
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

revoke all on function public.provision_shop_critical(
  uuid, text, text, text, text, timestamptz, uuid, text, text, text, text, text, text, text, text, text, text, boolean
) from public;
grant execute on function public.provision_shop_critical(
  uuid, text, text, text, text, timestamptz, uuid, text, text, text, text, text, text, text, text, text, text, boolean
) to service_role;
