-- One waitlist row per phone number.

create unique index if not exists waitlist_phone_uidx on public.waitlist (phone);
