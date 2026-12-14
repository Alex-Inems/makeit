-- Storefront engagement: reviews, likes, and saves (products + images).
-- Safe to re-run. Requires public.shops, products, customers, product_media.

do $$
begin
  if to_regclass('public.shops') is null then
    raise exception 'public.shops is missing. Do not re-run 0003 on a live DB — restore shops first.';
  end if;
  if to_regclass('public.products') is null
     or to_regclass('public.customers') is null
     or to_regclass('public.product_media') is null then
    raise exception 'Commerce tables incomplete (products / customers / product_media).';
  end if;
end $$;

do $$ begin
  create type public.review_status as enum ('pending', 'published', 'rejected');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  guest_token text,
  author_name text not null,
  author_email text,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text not null,
  status public.review_status not null default 'published',
  created_at timestamptz not null default now()
);

create index if not exists product_reviews_product_idx on public.product_reviews (product_id, status, created_at desc);
create index if not exists product_reviews_shop_idx on public.product_reviews (shop_id, status, created_at desc);

create table if not exists public.shop_reviews (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  guest_token text,
  author_name text not null,
  author_email text,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text not null,
  status public.review_status not null default 'published',
  created_at timestamptz not null default now()
);

create index if not exists shop_reviews_shop_idx on public.shop_reviews (shop_id, status, created_at desc);

create table if not exists public.product_likes (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete cascade,
  guest_token text,
  created_at timestamptz not null default now(),
  check (customer_id is not null or guest_token is not null)
);

create unique index if not exists product_likes_customer_uidx
  on public.product_likes (shop_id, product_id, customer_id)
  where customer_id is not null;
create unique index if not exists product_likes_guest_uidx
  on public.product_likes (shop_id, product_id, guest_token)
  where guest_token is not null;
create index if not exists product_likes_product_idx on public.product_likes (product_id);

create table if not exists public.product_saves (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete cascade,
  guest_token text,
  created_at timestamptz not null default now(),
  check (customer_id is not null or guest_token is not null)
);

create unique index if not exists product_saves_customer_uidx
  on public.product_saves (shop_id, product_id, customer_id)
  where customer_id is not null;
create unique index if not exists product_saves_guest_uidx
  on public.product_saves (shop_id, product_id, guest_token)
  where guest_token is not null;
create index if not exists product_saves_visitor_idx on public.product_saves (shop_id, created_at desc);

create table if not exists public.media_saves (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  media_id uuid not null references public.product_media (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete cascade,
  guest_token text,
  created_at timestamptz not null default now(),
  check (customer_id is not null or guest_token is not null)
);

create unique index if not exists media_saves_customer_uidx
  on public.media_saves (shop_id, media_id, customer_id)
  where customer_id is not null;
create unique index if not exists media_saves_guest_uidx
  on public.media_saves (shop_id, media_id, guest_token)
  where guest_token is not null;
create index if not exists media_saves_visitor_idx on public.media_saves (shop_id, created_at desc);

alter table public.product_reviews enable row level security;
alter table public.shop_reviews enable row level security;
alter table public.product_likes enable row level security;
alter table public.product_saves enable row level security;
alter table public.media_saves enable row level security;

-- Refresh PostgREST schema cache so the API sees the new tables immediately.
notify pgrst, 'reload schema';
