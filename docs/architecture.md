# Architecture

## Tenancy

Every merchant is a row in `shops`. The free hostname is `{handle}.{apex}` (`shop_domain`). Optional custom domains live in `domains` and may be set as `primary_domain`. `proxy.ts`:

1. If the host has a store slug, rewrite into the storefront and set `x-makeit-store`.
2. If the host is a connected custom domain, resolve the shop via `findShopByHost`.
3. If the path is `/admin` or `/stores` on a store host, redirect to the platform host.
4. Gate `/admin` (except login/signup) on the `makeit_account` cookie.

APIs also accept `?store=` or `x-makeit-store` so local tools can target a shop without a subdomain.

Domain connect UI: **Settings → Shop link** → `app/api/shop/domains` → `lib/shop/domains.ts` + `lib/hosting/vercel-domains.ts`.

## Auth

- `makeit_account` — HMAC-signed account id (`ADMIN_SECRET`)
- `makeit_shop` — selected shop id for admin
- Supabase Auth (email/phone) when `NEXT_PUBLIC_SUPABASE_ANON_KEY` is set; merchants verify email before publishing products
- File fallback `.data/auth.json` exists only when Postgres accounts are missing and `NODE_ENV` is not production

`lib/auth/store.ts` is the account table. `lib/shop/guard.ts` is admin API auth.

## Money and checkout

Prices, cart totals, and Paystack amounts are **integer kobo**. `completeCheckout` in `lib/shop/cart.ts` writes the order, lines, inventory decrement, and a pending transaction. Bank transfer / OPay details and Paystack keys live in `shop_settings.payments` (`lib/shop/payments.ts`). The secret key never leaves the server; paid confirmation verifies with Paystack (`lib/shop/paystack.ts`).

## Storefront chrome

`app/(storefront)/layout.tsx` loads the shop + brand and wraps pages in `StoreChrome`. Brand JSON (`tagline`, `video_url`, WhatsApp) sits on `shop_settings.brand`. The WhatsApp FAB is omitted when the shop has no valid phone.

## Uploads

Product images and homepage video go to the Supabase `storefront` bucket (`lib/shop/upload.ts`). Homepage video is capped at 50MB; the player streams through `/api/shop/home-video` so the public page does not embed a downloadable file URL.

## Optional pipeline

`lib/jobs/`, `lib/galleries/`, `lib/screenshots/`, and `lib/r2/` implement gallery discovery and Playwright screenshots. They need R2 env vars. Shops do not.
