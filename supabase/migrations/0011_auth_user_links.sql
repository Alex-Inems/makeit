-- Link merchant accounts and shop customers to Supabase Auth users.
-- Safe to re-run.

alter table public.accounts
  add column if not exists auth_user_id uuid unique,
  add column if not exists phone text;

alter table public.customers
  add column if not exists auth_user_id uuid;

create unique index if not exists customers_shop_auth_user_uidx
  on public.customers (shop_id, auth_user_id)
  where auth_user_id is not null;

create index if not exists accounts_auth_user_idx on public.accounts (auth_user_id);
create index if not exists customers_auth_user_idx on public.customers (auth_user_id);
