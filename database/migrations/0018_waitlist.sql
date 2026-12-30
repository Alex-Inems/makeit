-- Launch waitlist leads collected from /waitlist.

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique,
  phone text not null,
  sells_already boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists waitlist_created_idx on public.waitlist (created_at desc);

alter table public.waitlist enable row level security;
