-- Opens, clicks, and delivery for messages Yangaa sends.

alter table public.email_messages
  add column if not exists delivered_at timestamptz,
  add column if not exists opened_at timestamptz,
  add column if not exists open_count integer not null default 0,
  add column if not exists click_count integer not null default 0;

alter table public.email_messages drop constraint if exists email_messages_status_chk;
alter table public.email_messages
  add constraint email_messages_status_chk check (status in ('queued', 'sent', 'failed', 'suppressed'));
