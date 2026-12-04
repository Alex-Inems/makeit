-- MAKEIT template acquisition schema
-- Service role bypasses RLS; anon has no policies.

create extension if not exists "pgcrypto";

create type public.template_status as enum (
  'discovered',
  'inspecting',
  'validated',
  'rejected',
  'approved',
  'duplicate'
);

create type public.job_type as enum (
  'discover',
  'inspect',
  'validate',
  'screenshot'
);

create type public.job_status as enum (
  'queued',
  'running',
  'paused',
  'completed',
  'failed',
  'cancelled'
);

create type public.licence_reuse as enum (
  'unknown',
  'permissive',
  'copyleft',
  'non_commercial',
  'proprietary',
  'none_found'
);

create table public.template_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  adapter text not null,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.template_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  industry text,
  search_queries text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.template_frameworks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  detect_hints text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.template_licences (
  id uuid primary key default gen_random_uuid(),
  spdx_id text not null unique,
  name text not null,
  url text,
  reuse_class public.licence_reuse not null default 'unknown',
  allows_commercial boolean,
  requires_attribution boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.template_sources (id) on delete restrict,
  external_id text not null,
  slug text not null unique,
  name text not null,
  description text,
  repo_url text not null,
  clone_url text,
  homepage_url text,
  default_branch text,
  owner_login text,
  owner_type text,
  language text,
  stars integer not null default 0,
  forks integer not null default 0,
  open_issues integer not null default 0,
  topics text[] not null default '{}',
  tags text[] not null default '{}',
  industry text,
  category_id uuid references public.template_categories (id) on delete set null,
  framework_id uuid references public.template_frameworks (id) on delete set null,
  licence_id uuid references public.template_licences (id) on delete set null,
  licence_spdx text,
  attribution text,
  status public.template_status not null default 'discovered',
  quality_score numeric,
  duplicate_of uuid references public.templates (id) on delete set null,
  is_fork boolean not null default false,
  archived boolean not null default false,
  github_created_at timestamptz,
  last_pushed_at timestamptz,
  validation jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_notes text,
  unique (source_id, external_id),
  unique (repo_url)
);

create table public.template_screenshots (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates (id) on delete cascade,
  kind text not null default 'desktop',
  url text,
  storage_path text,
  source text not null default 'playwright',
  captured_at timestamptz not null default now()
);

create table public.template_components (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates (id) on delete cascade,
  name text not null,
  kind text,
  path text,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.template_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  type public.job_type not null,
  status public.job_status not null default 'queued',
  source_id uuid references public.template_sources (id) on delete set null,
  category_id uuid references public.template_categories (id) on delete set null,
  framework_id uuid references public.template_frameworks (id) on delete set null,
  query text,
  cursor jsonb not null default '{}'::jsonb,
  progress jsonb not null default '{"found":0,"inserted":0,"updated":0,"skipped":0,"errors":0}'::jsonb,
  error text,
  attempts integer not null default 0,
  max_attempts integer not null default 8,
  run_after timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  heartbeat_at timestamptz,
  created_at timestamptz not null default now()
);

create index templates_status_idx on public.templates (status);
create index templates_industry_idx on public.templates (industry);
create index templates_stars_idx on public.templates (stars desc);
create index templates_licence_idx on public.templates (licence_spdx);
create index templates_updated_idx on public.templates (last_pushed_at desc);
create index templates_homepage_idx on public.templates (homepage_url) where homepage_url is not null;
create index jobs_status_idx on public.template_processing_jobs (status, run_after);
create index screenshots_template_idx on public.template_screenshots (template_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger templates_touch
before update on public.templates
for each row execute procedure public.touch_updated_at();

alter table public.template_sources enable row level security;
alter table public.template_categories enable row level security;
alter table public.template_frameworks enable row level security;
alter table public.template_licences enable row level security;
alter table public.templates enable row level security;
alter table public.template_screenshots enable row level security;
alter table public.template_components enable row level security;
alter table public.template_processing_jobs enable row level security;

insert into public.template_sources (slug, name, adapter)
values ('github', 'GitHub', 'github')
on conflict (slug) do nothing;

insert into public.template_frameworks (slug, name, detect_hints) values
  ('html-css', 'HTML/CSS', array['index.html', '.html']),
  ('react', 'React', array['react', 'react-dom']),
  ('nextjs', 'Next.js', array['next']),
  ('tailwind', 'Tailwind CSS', array['tailwindcss']),
  ('bootstrap', 'Bootstrap', array['bootstrap']),
  ('vue', 'Vue', array['vue']),
  ('other', 'Other', array[]::text[])
on conflict (slug) do nothing;

insert into public.template_categories (slug, name, industry, description) values
  ('saas-landing', 'SaaS landing pages', 'saas', 'Marketing and product landing pages for software'),
  ('ecommerce', 'E-commerce storefronts', 'ecommerce', 'Shops, product grids, checkout-oriented sites'),
  ('restaurant', 'Restaurant websites', 'restaurant', 'Menus, reservations, hospitality'),
  ('hotel', 'Hotel websites', 'hotel', 'Lodging, booking, property showcases'),
  ('real-estate', 'Real estate websites', 'real_estate', 'Listings, agencies, property detail'),
  ('agency', 'Agency websites', 'agency', 'Studios, consultancies, service firms'),
  ('portfolio', 'Portfolio websites', 'portfolio', 'Personal and studio portfolios'),
  ('business', 'Business websites', 'business', 'General SME / company sites'),
  ('html-templates', 'HTML/CSS templates', 'generic', 'Static HTML/CSS website templates'),
  ('react-templates', 'React templates', 'generic', 'React website templates'),
  ('next-templates', 'Next.js templates', 'generic', 'Next.js website templates')
on conflict (slug) do nothing;

insert into public.template_licences (spdx_id, name, url, reuse_class, allows_commercial, requires_attribution, notes) values
  ('MIT', 'MIT License', 'https://spdx.org/licenses/MIT.html', 'permissive', true, true, 'Permissive. Attribution required. Not a grant to redistribute third-party assets.'),
  ('Apache-2.0', 'Apache License 2.0', 'https://spdx.org/licenses/Apache-2.0.html', 'permissive', true, true, null),
  ('BSD-2-Clause', 'BSD 2-Clause', 'https://spdx.org/licenses/BSD-2-Clause.html', 'permissive', true, true, null),
  ('BSD-3-Clause', 'BSD 3-Clause', 'https://spdx.org/licenses/BSD-3-Clause.html', 'permissive', true, true, null),
  ('Unlicense', 'The Unlicense', 'https://spdx.org/licenses/Unlicense.html', 'permissive', true, false, null),
  ('0BSD', 'BSD Zero Clause', 'https://spdx.org/licenses/0BSD.html', 'permissive', true, false, null),
  ('ISC', 'ISC License', 'https://spdx.org/licenses/ISC.html', 'permissive', true, true, null),
  ('GPL-3.0', 'GNU GPL v3', 'https://spdx.org/licenses/GPL-3.0-only.html', 'copyleft', true, true, 'Copyleft. Distribution of derivatives must stay GPL.'),
  ('GPL-2.0', 'GNU GPL v2', 'https://spdx.org/licenses/GPL-2.0-only.html', 'copyleft', true, true, null),
  ('AGPL-3.0', 'GNU AGPL v3', 'https://spdx.org/licenses/AGPL-3.0-only.html', 'copyleft', true, true, 'Network copyleft. Unsuitable for closed SaaS without compliance.'),
  ('LGPL-3.0', 'GNU LGPL v3', 'https://spdx.org/licenses/LGPL-3.0-only.html', 'copyleft', true, true, null),
  ('MPL-2.0', 'Mozilla Public License 2.0', 'https://spdx.org/licenses/MPL-2.0.html', 'copyleft', true, true, 'File-level copyleft.'),
  ('CC-BY-4.0', 'Creative Commons Attribution 4.0', 'https://spdx.org/licenses/CC-BY-4.0.html', 'permissive', true, true, 'CC is often a poor fit for software.'),
  ('CC-BY-NC-4.0', 'CC BY-NC 4.0', 'https://spdx.org/licenses/CC-BY-NC-4.0.html', 'non_commercial', false, true, 'Not commercially reusable.'),
  ('CC0-1.0', 'CC0 1.0', 'https://spdx.org/licenses/CC0-1.0.html', 'permissive', true, false, null),
  ('NOASSERTION', 'No license asserted', null, 'none_found', false, true, 'Treat as all-rights-reserved. Do not redistribute.'),
  ('OTHER', 'Other / unmapped', null, 'unknown', null, true, 'Requires manual legal review.')
on conflict (spdx_id) do nothing;
