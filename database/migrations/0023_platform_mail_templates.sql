-- Copy for Yangaa's own automatic emails, and the defaults shops inherit until they write their own.

create table if not exists public.platform_mail_templates (
  id text primary key,
  subject text not null,
  body text not null,
  updated_at timestamptz not null default now()
);

alter table public.platform_mail_templates enable row level security;
