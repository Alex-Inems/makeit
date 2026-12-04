# MAKEIT — template acquisition

Intake for an AI website generator: collect **live website designs** from public design galleries, screenshot them with Playwright, store images on **Cloudflare R2**, and keep metadata in Supabase.

We store **URLs, attribution, and our own screenshots** of public pages — not copies of gallery assets or third-party source.

## Pipeline

1. Discover designs on Landbook (paginated). Save the live site URL.
2. Open that URL in Playwright.
3. Capture a **full-page desktop** screenshot and a **mobile** screenshot.
4. Upload both PNGs to Cloudflare R2.
5. Store the R2 URLs on `template_screenshots` in Supabase.

Target: **2,000** designs. Jobs are resumable; one gallery page or one site per tick.

## Setup

1. Create a Supabase project and run `supabase/migrations/0001_init.sql` then `0002_design_galleries.sql`.
2. Create an R2 bucket, API token (Object Read & Write), and public access (r2.dev URL or custom domain).
3. Copy `.env.example` to `.env.local`.
4. `npm install`
5. `npx playwright install chromium`
6. `npm run dev` → [http://localhost:3000/admin](http://localhost:3000/admin)

Start **Discover** (Design galleries, limit 2000), then **Screenshot**.
