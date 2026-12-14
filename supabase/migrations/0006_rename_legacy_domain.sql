-- Rename legacy domain / inventory identifiers for databases that already applied 0003.

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'shops' and column_name = 'myshopify_domain'
  ) then
    alter table public.shops rename column myshopify_domain to shop_domain;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_enum e
    join pg_type t on t.oid = e.enumtypid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'inventory_tracking' and e.enumlabel = 'shopify'
  ) then
    alter type public.inventory_tracking rename value 'shopify' to 'tracked';
  end if;
end $$;

do $$
begin
  if to_regclass('public.apps') is not null then
    update public.apps set api_key = 'makeit-email' where api_key = 'shopify-email';
    update public.apps set api_key = 'makeit-flow' where api_key = 'shopify-flow';
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'shops' and column_name = 'shop_domain'
  ) then
    update public.shops
    set shop_domain = replace(shop_domain, '.myshopify.test', '.makeit.test'),
        primary_domain = case
          when primary_domain is null then null
          else replace(primary_domain, '.myshopify.test', '.makeit.test')
        end
    where shop_domain like '%.myshopify.test'
       or primary_domain like '%.myshopify.test';
  end if;
end $$;

do $$
begin
  if to_regclass('public.domains') is not null then
    update public.domains
    set host = replace(host, '.myshopify.test', '.makeit.test')
    where host like '%.myshopify.test';
  end if;
end $$;
