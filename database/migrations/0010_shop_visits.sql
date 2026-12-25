-- Storefront visit tracking for shop analytics.
-- Safe to re-run. Requires public.shops and public.customers.

do $$
begin
  if to_regclass('public.shops') is null then
    raise exception 'public.shops is missing. Do not re-run 0003 on a live DB — restore shops first.';
  end if;
end $$;

create table if not exists public.shop_visits (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  guest_token text,
  customer_id uuid references public.customers (id) on delete set null,
  path text not null default '/',
  created_at timestamptz not null default now(),
  constraint shop_visits_visitor_chk check (guest_token is not null or customer_id is not null)
);

create index if not exists shop_visits_shop_created_idx
  on public.shop_visits (shop_id, created_at desc);

create index if not exists shop_visits_shop_guest_idx
  on public.shop_visits (shop_id, guest_token, created_at desc);

create index if not exists shop_visits_shop_customer_idx
  on public.shop_visits (shop_id, customer_id, created_at desc);
