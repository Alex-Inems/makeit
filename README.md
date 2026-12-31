# Yangaa

Yangaa is multi-tenant commerce for Nigerian businesses, operated by TheBaleLabs Ltd. A merchant gets a dashboard and a storefront on `{handle}.yangaa.store`. Shoppers pay the store by card or transfer through Bachs, by transfer to the store’s own account, or on delivery.

Online checkout is collected by TheBaleLabs Ltd for the store. The amount on the checkout page is the full amount the customer pays. Yangaa’s marketplace fee comes out of the store’s share. The fee percent is `BACHS_PLATFORM_FEE_PERCENT` (5 unless you change it).

The repo also contains an optional **design-gallery pipeline** (discover public sites, screenshot them, store metadata). That pipeline is separate from shops.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Supabase (Postgres + Storage)
- Host routing in `proxy.ts` (this is not the Next.js 12 `middleware.ts` you may remember)

## Local setup

1. Node 20+ (`nvm use` if you have nvm).
2. Create a Supabase project and run the SQL in `database/migrations/` **in order** (`0001` … latest, including auth, visits, email-verify, and digital products).
3. Copy `.env.example` to `.env.local`. Fill Supabase, `ADMIN_SECRET`, and the public app URL. Group the rest the same way the example is grouped: Google, Vercel, Bachs, Amazon SES, then optional keys.
4. Bachs: `BACHS_API_KEY` is `sk_sandbox_…` until you go live, then `sk_live_…`. `BACHS_WEBHOOK_SECRET` is the signing secret for `https://www.yangaa.store/api/bachs/webhook`. If you create two destinations (account events and connected-account events), put both secrets in that one variable, separated by a comma. A live key and a live webhook secret belong on Vercel production as well, and they apply on the next deploy.
5. Production apex: `NEXT_PUBLIC_APP_DOMAIN=yangaa.store`.
6. Custom-domain auto-connect (optional): `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, and `VERCEL_TEAM_ID` if the project is on a team.
7. `npm install` then `npm run dev`

| What | URL |
| --- | --- |
| Merchant login | http://localhost:3000/dashboard/login |
| Platform admin | http://localhost:3000/admin |
| A store (after you create one) | http://{handle}.lvh.me:3000 |

`lvh.me` resolves to localhost so store subdomains work without editing your hosts file.

```bash
npm run lint
npm run typecheck
npm test
```

## Layout (short)

| Path | Purpose |
| --- | --- |
| `frontend/components/` | Shopper and admin UI |
| `frontend/storefront/` | Storefront helpers |
| `app/(storefront)/` | Shopper routes |
| `app/admin/` | Merchant admin routes |
| `backend/shop/` | Tenancy, catalog, cart, domains, payments |
| `backend/auth/` | Accounts and cookies |
| `backend/supabase/` | Database clients |
| `app/api/shop/` | Shop + admin JSON APIs |
| `database/migrations/` | Schema SQL, run in order |
| `lib/hosting/` | Vercel domain attach / DNS helpers |
| `lib/env/public.ts` | Browser-safe env only |
| `proxy.ts` | Host-based routing |

## What not to do

- Do not commit `.env.local` or push secrets.
- Do not put secrets in `NEXT_PUBLIC_*` or import `lib/env.ts` / `backend/supabase/admin` from Client Components.
- Do not hardcode a production domain; use `NEXT_PUBLIC_APP_DOMAIN`.
- Do not serve stores as `/s/{handle}`. Public URLs are `{handle}.{apex}` (or a connected custom domain).
- Store prices as **integer kobo**, not naira floats.

## Payments and privacy

Online orders are fulfilled from a verified Bachs webhook, not from the browser returning to the site. A store can take online payment after it adds a payout bank and that bank is approved.

Personal data follows Nigerian data protection rules. The platform notices are `/privacy`, `/cookies`, and `/terms`. Each store also has its own privacy, cookie, terms, delivery, and refund pages. A cookie notice lets a visitor accept optional visit counts or keep essential cookies only. Essential cookies cover sign-in, cart, and security. Visit counts stay off until the visitor accepts them.

Read [CONTRIBUTING.md](CONTRIBUTING.md), [docs/architecture.md](docs/architecture.md), and [docs/security.md](docs/security.md) before changing routing, auth, domains, or checkout.
