-- Merchant payout ledger: pending hold (~24h for payment issues), then available.
-- Safe to re-run.

do $$
begin
  if to_regclass('public.shops') is null then
    raise exception 'public.shops is missing. Apply earlier commerce migrations first.';
  end if;
end $$;

create table if not exists public.shop_balance_entries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  paystack_reference text,
  amount_gross integer not null default 0,
  amount_fee integer not null default 0,
  amount_net integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'available', 'reversed')),
  available_at timestamptz not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists shop_balance_entries_shop_order_uidx
  on public.shop_balance_entries (shop_id, order_id)
  where order_id is not null;

create index if not exists shop_balance_entries_shop_status_idx
  on public.shop_balance_entries (shop_id, status, available_at);

alter table public.shop_balance_entries enable row level security;

comment on table public.shop_balance_entries is
  'Merchant earnings ledger. Pending until available_at (payment-issue hold), then available.';
