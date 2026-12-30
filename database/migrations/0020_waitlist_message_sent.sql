-- Track which waitlist people have already been messaged.

alter table public.waitlist
  add column if not exists message_sent boolean not null default false;

alter table public.waitlist
  add column if not exists message_sent_at timestamptz;
