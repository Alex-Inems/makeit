# Security

## Client vs server

| Safe in the browser | Server only |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `SUPABASE_SERVICE_ROLE_KEY` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `ADMIN_SECRET` |
| `NEXT_PUBLIC_APP_DOMAIN` | `VERCEL_TOKEN`, `VERCEL_PROJECT_ID` |
| Paystack **public** key | Paystack **secret** key |
| | `XAI_API_KEY`, `GITHUB_TOKEN`, R2 keys |

- Public env helpers live in `lib/env/public.ts`.
- Secrets and service clients use `import "server-only"` (`lib/env.ts`, `lib/supabase/admin.ts`, `lib/hosting/vercel-domains.ts`, `lib/auth/session.ts`, `lib/shop/paystack.ts`, …).
- Never prefix a secret with `NEXT_PUBLIC_`.

## Custom domains

Merchants add a host in **Settings → Shop link**. The API saves it and registers it on Vercel (`lib/hosting/vercel-domains.ts`). DNS instructions use Vercel’s CNAME / A targets. SSL completes after DNS propagates — no manual Vercel dashboard step when `VERCEL_TOKEN` + `VERCEL_PROJECT_ID` are set.

## Paystack

`/api/shop/checkout/paid` verifies the transaction with Paystack using the shop secret (or `PAYSTACK_SECRET_KEY`). Settings APIs redact `paystack_secret_key` before JSON reaches the admin UI.

## Health

`GET /api/health` returns booleans only (`ok`, `commerce`, `pipeline`, `auth`, `domains`). It does not list missing secret names.

## Storefront visit analytics

`shop_visits` stores shop id, path, optional customer id, and an opaque guest cookie — not IPs or device fingerprints for ads. Admin analytics summarizes traffic (totals, trend, top pages) and paginates visitor lists so thousands of rows never dump into the UI. This is ordinary first-party shop analytics; merchants in GDPR-style regions should still mention cookies/analytics in their store privacy policy.
