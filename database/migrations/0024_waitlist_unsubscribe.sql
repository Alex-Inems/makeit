alter table public.waitlist
  add column if not exists unsubscribed_at timestamptz;
