-- Digital products (PDF / files) delivered behind paid orders.
-- Safe to re-run. Does not recreate 0003 tables.

do $$
begin
  if to_regclass('public.products') is null then
    raise exception 'public.products is missing. Apply earlier commerce migrations first.';
  end if;
end $$;

alter table public.products
  add column if not exists is_digital boolean not null default false;

alter table public.products
  add column if not exists digital_storage_path text;

alter table public.products
  add column if not exists digital_filename text;

alter table public.products
  add column if not exists digital_content_type text;

alter table public.products
  add column if not exists digital_size_bytes integer;

comment on column public.products.is_digital is 'When true, fulfilment is a download after payment — not physical shipping.';
comment on column public.products.digital_storage_path is 'Private object path in the digital-goods storage bucket.';
