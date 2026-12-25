# MAKEIT

Multi-tenant commerce for Nigerian SMEs. Merchants get an admin and a storefront on `{handle}.{apex}`; shoppers check out with bank transfer (including OPay and other wallets), Paystack, a payment link, or pay on delivery.

The repo also contains an optional **design-gallery pipeline** (discover public sites, screenshot them, store metadata). That pipeline is separate from shops.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Supabase (Postgres + Storage)
- Host routing in `proxy.ts` (this is not the Next.js 12 `middleware.ts` you may remember)

## Local setup

1. Node 20+ (`nvm use` if you have nvm).
2. Create a Supabase project and run the SQL in `database/migrations/` **in order** (`0001` … latest, including auth, visits, email-verify, and digital products).
3. Copy `.env.example` to `.env.local` and fill at least `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_SECRET`.
4. For email/phone login: `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Production apex: `NEXT_PUBLIC_APP_DOMAIN=yangaa.store` (or your domain).
6. Custom-domain auto-connect (optional): `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, and `VERCEL_TEAM_ID` if the project is on a team.
7. `npm install` then `npm run dev`

| What | URL |
| --- | --- |
| Admin / signup | http://localhost:3000/admin |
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

Read [CONTRIBUTING.md](CONTRIBUTING.md), [docs/architecture.md](docs/architecture.md), and [docs/security.md](docs/security.md) before changing routing, auth, domains, or checkout.
