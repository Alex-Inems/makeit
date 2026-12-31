-- Outbound mail queue for Yangaa and each store. SES sends these rows.

create table if not exists public.email_suppressions (
  email text primary key,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.email_messages (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops (id) on delete cascade,
  kind text not null,
  dedupe_key text not null unique,
  to_email text not null,
  from_email text not null,
  reply_to text,
  subject text not null,
  html text not null,
  text_body text not null,
  status text not null default 'queued',
  ses_message_id text,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint email_messages_status_chk check (status in ('queued', 'sent', 'failed', 'suppressed'))
);

create index if not exists email_messages_queued_idx on public.email_messages (created_at) where status = 'queued';
create index if not exists email_messages_shop_idx on public.email_messages (shop_id, created_at desc);

alter table public.email_messages enable row level security;
alter table public.email_suppressions enable row level security;
