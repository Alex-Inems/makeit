-- Speeds the storefront grid: newest-first pages filter by shop and status, then sort by created time.
create index if not exists products_shop_status_created_idx
  on public.products (shop_id, status, created_at desc);
