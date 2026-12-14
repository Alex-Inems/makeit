-- Merchant email verification before selling.
-- Existing accounts are grandfathered as verified. Safe to re-run.

alter table public.accounts
  add column if not exists email_verified_at timestamptz;

update public.accounts
set email_verified_at = coalesce(email_verified_at, created_at, now())
where email_verified_at is null;

create index if not exists accounts_email_verified_idx
  on public.accounts (email_verified_at);
