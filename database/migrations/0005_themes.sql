alter table public.themes add column if not exists preset text;
alter table public.themes add column if not exists settings jsonb not null default '{}'::jsonb;

update public.themes
set preset = coalesce(nullif(preset, ''), 'studio')
where preset is null or preset = '';

create index if not exists themes_shop_role_idx on public.themes (shop_id, role);
