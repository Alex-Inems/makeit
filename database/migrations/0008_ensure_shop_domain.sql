-- Ensure shops.shop_domain exists (rename from legacy myshopify_domain when needed).

do $$
begin
  if to_regclass('public.shops') is null then
    raise exception 'public.shops is missing. Restore from backup or run 0003_commerce.sql only if you accept a full reset.';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'shops' and column_name = 'myshopify_domain'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'shops' and column_name = 'shop_domain'
  ) then
    alter table public.shops rename column myshopify_domain to shop_domain;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'shops' and column_name = 'shop_domain'
  ) then
    raise exception 'shops.shop_domain is still missing. Check the shops table columns in the Table Editor.';
  end if;
end $$;
