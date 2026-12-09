# MAKEIT

Multi-tenant commerce for Nigerian SMEs. Merchants get an admin and a storefront on `{handle}.{apex}`; shoppers check out with bank transfer (including OPay and other wallets), Paystack, a payment link, or pay on delivery.

The repo also contains an optional **design-gallery pipeline** (discover public sites, screenshot them, store metadata). That pipeline is separate from shops.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Supabase (Postgres + Storage)
- Host routing in `proxy.ts` (this is not the Next.js 12 `middleware.ts` you may remember)

## Local setup

1. Node 20+ (`nvm use` if you have nvm).
2. Create a Supabase project and run the SQL in `supabase/migrations/` **in order**: `0001` → `0005`.
3. Copy `.env.example` to `.env.local` and fill at least `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_SECRET`.
4. `npm install`
5. `npm run dev`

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

## What not to do

- Do not commit `.env.local` or push secrets.
- Do not hardcode a production domain; use `NEXT_PUBLIC_APP_DOMAIN`.
- Do not serve stores as `/s/{handle}`. Public URLs are `{handle}.{apex}`.
- Store prices as **integer kobo**, not naira floats.

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/architecture.md](docs/architecture.md) before changing routing, auth, or checkout.
