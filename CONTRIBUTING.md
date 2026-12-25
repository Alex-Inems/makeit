# Contributing

## Before you start

1. Follow the setup in the README.
2. Run `npm run lint`, `npm run typecheck`, and `npm test`.
3. Keep PRs small and scoped. Do not mix storefront UI with the gallery pipeline.

## Layout

| Path | Purpose |
| --- | --- |
| `frontend/components/` | Shopper and admin UI |
| `frontend/storefront/` | Storefront theme, brand, and client helpers |
| `app/(storefront)/` | Shopper routes (home, product, cart, checkout, policies) |
| `app/admin/` | Merchant admin routes |
| `backend/shop/` | Tenancy, catalog, cart, domains, payments, policies |
| `backend/auth/` | Accounts and cookies |
| `backend/supabase/` | Database clients. Server clients stay off the browser |
| `app/api/shop/` | Store and admin JSON APIs |
| `database/migrations/` | Schema. Add a new numbered file; do not edit applied ones unless you must |
| `lib/hosting/` | Vercel domain registration + DNS helpers |
| `lib/env/public.ts` | Browser-safe env (anon Supabase only) |
| `proxy.ts` | Host-based routing (admin vs `{handle}.apex` / custom domain) |
| `docs/security.md` | Secrets boundary, domains, Paystack |

## Next.js 16 notes

This app uses `cacheComponents`. That is not the Next.js 14 mental model.

- Request interception lives in **`proxy.ts`**, not `middleware.ts`.
- Do **not** add `export const runtime = "nodejs"` on App Router route handlers. It fails with `cacheComponents`. Use `maxDuration` if a route may run long (uploads, video stream).
- Prefer reading `node_modules/next/dist/docs/` over older blog posts when an API looks unfamiliar.
- Client pages that need `useSearchParams` must sit inside a `<Suspense>` boundary.

## Product rules

- **Product photos:** a live product must have at least one image. The storefront never lists a product without a photo.
- **Money:** integer kobo in the database and APIs. Format for display with `formatMoney`.
- **Stores:** `{handle}.{NEXT_PUBLIC_APP_DOMAIN}` in production, `{handle}.lvh.me:3000` locally. Isolating shops by host is mandatory.
- **Signup:** one form creates the account and the first store. Emails must be unique.
- **WhatsApp:** the storefront widget uses `shops.phone` / brand WhatsApp. New stores copy the signup number.
- **Homepage video:** poster on first paint; stream for playback only (`/api/shop/home-video`). Do not offer a download.
- **MAKEIT** is the host, not the seller. Policy copy must keep that line.

## Style

- TypeScript strict. No `any` in new code unless a third-party type forces it.
- Shared shopper fallbacks live in `frontend/storefront/defaults.ts` (`emptyStoreBrand`), not copy-pasted page objects.
- Server secrets go through `lib/env.ts` (`server-only`). Client code may only import `lib/env/public.ts`. Do not read `process.env.SUPABASE_SERVICE_*` or tokens in feature/UI code.
- Keep storefront CSS in `app/storefront.css`. Contrast must stay readable (no white-on-white or black-on-black).
- `npm run lint` should stay green. Do not rename helpers to `use*` unless they are React hooks.

## Pull requests

Describe **why**. Include how you tested (admin path, `{handle}.lvh.me` storefront, empty/error states). Do not include `.env.local`, credentials, or production dumps.
