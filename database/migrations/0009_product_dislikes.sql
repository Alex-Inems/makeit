-- Public thumbs-down reactions (add-only; no deletes from the app).

create table if not exists public.product_dislikes (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete cascade,
  guest_token text,
  created_at timestamptz not null default now(),
  check (customer_id is not null or guest_token is not null)
);

create unique index if not exists product_dislikes_customer_uidx
  on public.product_dislikes (shop_id, product_id, customer_id)
  where customer_id is not null;
create unique index if not exists product_dislikes_guest_uidx
  on public.product_dislikes (shop_id, product_id, guest_token)
  where guest_token is not null;
create index if not exists product_dislikes_product_idx on public.product_dislikes (product_id);

alter table public.product_dislikes enable row level security;

notify pgrst, 'reload schema';
