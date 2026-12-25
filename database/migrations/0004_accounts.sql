-- Platform merchant accounts. Each account owns one or more shops.

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  first_name text,
  last_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.account_shops (
  account_id uuid not null references public.accounts (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  role text not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (account_id, shop_id)
);

create index if not exists account_shops_shop_idx on public.account_shops (shop_id);

alter table public.accounts enable row level security;
alter table public.account_shops enable row level security;
