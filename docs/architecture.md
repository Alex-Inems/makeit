# Architecture

## Tenancy

Every merchant is a row in `shops`. The public hostname is `{handle}.{apex}` (`myshopify_domain` / `primary_domain` on the shop). `proxy.ts`:

1. If the host has a store slug, rewrite into the storefront and set `x-makeit-store`.
2. If the path is `/admin` or `/stores` on a store host, redirect to the platform host.
3. Gate `/admin` (except login/signup) on the `makeit_account` cookie.

APIs also accept `?store=` or `x-makeit-store` so local tools can target a shop without a subdomain.

## Auth

- `makeit_account` — HMAC-signed account id (`ADMIN_SECRET`)
- `makeit_shop` — selected shop id for admin
- File fallback `.data/auth.json` exists only when Postgres accounts are missing and `NODE_ENV` is not production

`lib/auth/store.ts` is the account table. `lib/shop/guard.ts` is admin API auth.

## Money and checkout

Prices, cart totals, and Paystack amounts are **integer kobo**. `completeCheckout` in `lib/shop/cart.ts` writes the order, lines, inventory decrement, and a pending transaction. Bank transfer / OPay details and Paystack keys live in `shop_settings.payments` (`lib/shop/payments.ts`).

## Storefront chrome

`app/(storefront)/layout.tsx` loads the shop + brand and wraps pages in `StoreChrome`. Brand JSON (`tagline`, `video_url`, WhatsApp) sits on `shop_settings.brand`. The WhatsApp FAB is omitted when the shop has no valid phone.

## Uploads

Product images and homepage video go to the Supabase `storefront` bucket (`lib/shop/upload.ts`). Homepage video is capped at 50MB; the player streams through `/api/shop/home-video` so the public page does not embed a downloadable file URL.

## Optional pipeline

`lib/jobs/`, `lib/galleries/`, `lib/screenshots/`, and `lib/r2/` implement gallery discovery and Playwright screenshots. They need R2 env vars. Shops do not.
