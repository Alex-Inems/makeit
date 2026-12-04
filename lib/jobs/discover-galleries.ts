import { listLandbookPage, resolveLandbookSite } from "@/lib/galleries/landbook";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { upsertGallerySite } from "@/lib/templates/upsert-site";
import type { ProcessingJob } from "@/lib/types/database";
import type { TickResult } from "./discover";

export type GalleryCursor = {
  adapter: "galleries";
  page: number;
  limit?: number | null;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runGalleryDiscoverTick(job: ProcessingJob): Promise<TickResult> {
  const db = supabaseAdmin();
  const { data: source } = await db.from("template_sources").select("id").eq("slug", "design-galleries").maybeSingle();
  if (!source) throw new Error("design-galleries source missing — run supabase/migrations/0002_design_galleries.sql");

  const cursor = (job.cursor as GalleryCursor) ?? { adapter: "galleries" as const, page: 1, limit: 2000 };
  const page = cursor.page ?? 1;
  const limit = typeof cursor.limit === "number" && cursor.limit > 0 ? cursor.limit : 2000;
  const already = job.progress.inserted + job.progress.updated;
  const remaining = Math.max(0, limit - already);

  if (remaining === 0) {
    return { found: 0, inserted: 0, updated: 0, skipped: 0, errors: 0, done: true, cursor };
  }

  const listing = await listLandbookPage(page);
  if (!listing.length) {
    return {
      found: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      done: true,
      cursor: { ...cursor, page },
    };
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let errors = 0;
  let found = 0;

  for (const item of listing) {
    if (inserted + updated >= remaining) break;
    try {
      const site = await resolveLandbookSite(item);
      await sleep(200);
      if (!site?.homepageUrl) {
        skipped += 1;
        continue;
      }
      found += 1;
      const result = await upsertGallerySite(site, { sourceId: source.id });
      if (result.inserted) inserted += 1;
      else updated += 1;
    } catch {
      errors += 1;
    }
  }

  const hitLimit = already + inserted + updated >= limit;
  const exhausted = listing.length < 10;

  return {
    found,
    inserted,
    updated,
    skipped,
    errors,
    done: hitLimit || exhausted,
    cursor: { adapter: "galleries", page: page + 1, limit },
  };
}
