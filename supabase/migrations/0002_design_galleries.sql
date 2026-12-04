-- Design-gallery discovery + R2 screenshot kinds

insert into public.template_sources (slug, name, adapter)
values ('design-galleries', 'Design galleries', 'galleries')
on conflict (slug) do nothing;

create unique index if not exists templates_homepage_unique
  on public.templates (homepage_url)
  where homepage_url is not null;

-- Collapse local-preview duplicates from the first inspect run
delete from public.template_screenshots
where id not in (
  select distinct on (template_id, kind) id
  from public.template_screenshots
  order by template_id, kind, captured_at desc nulls last, id desc
);

create unique index if not exists screenshots_template_kind_unique
  on public.template_screenshots (template_id, kind);
