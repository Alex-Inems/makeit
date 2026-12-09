import { createGitHubClient } from "@/lib/github/client";
import { DISCOVERY_QUERIES, filterQueries, type DiscoveryQuery } from "@/lib/github/queries";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { DiscoverCursor, ProcessingJob } from "@/lib/types/database";
import { upsertGitHubRepo } from "@/lib/templates/upsert";
import { runGalleryDiscoverTick } from "./discover-galleries";

export type TickResult = {
  found: number;
  inserted: number;
  updated: number;
  skipped: number;
  errors: number;
  done: boolean;
  cursor: DiscoverCursor | Record<string, unknown>;
  runAfter?: string;
};

function queriesFromJob(job: ProcessingJob): DiscoveryQuery[] {
  const cursor = job.cursor as DiscoverCursor;
  if (cursor.queries?.length) {
    return cursor.queries.map((item) => ({
      q: item.q,
      categorySlug: item.categorySlug,
      frameworkSlug: item.frameworkSlug,
      industry: item.industry,
    }));
  }
  return filterQueries({
    categorySlug: job.query ?? undefined,
  });
}

export async function runDiscoverTick(job: ProcessingJob): Promise<TickResult> {
  const adapter = (job.cursor as { adapter?: string }).adapter;
  if (adapter === "galleries") return runGalleryDiscoverTick(job);

  const db = supabaseAdmin();
  const github = createGitHubClient();
  const { data: source } = await db.from("template_sources").select("id").eq("slug", "github").single();
  if (!source) throw new Error("GitHub source row missing — run migrations");

  const cursor = (job.cursor as DiscoverCursor) ?? { queryIndex: 0, page: 1, perPage: 30, queries: [] };
  const queries =
    cursor.queries?.length > 0
      ? cursor.queries
      : queriesFromJob(job).map((item) => ({
          q: item.q,
          categorySlug: item.categorySlug,
          frameworkSlug: item.frameworkSlug,
          industry: item.industry,
        }));

  if (!queries.length) {
    const fallback = DISCOVERY_QUERIES.map((item) => ({
      q: item.q,
      categorySlug: item.categorySlug,
      frameworkSlug: item.frameworkSlug,
      industry: item.industry,
    }));
    queries.push(...fallback);
  }

  const queryIndex = cursor.queryIndex ?? 0;
  const page = cursor.page ?? 1;
  const perPage = cursor.perPage ?? 30;
  const limit = typeof cursor.limit === "number" && cursor.limit > 0 ? cursor.limit : null;
  const alreadyKept = job.progress.inserted + job.progress.updated;
  const remaining = limit ? Math.max(0, limit - alreadyKept) : null;

  if ((remaining !== null && remaining === 0) || queryIndex >= queries.length) {
    return {
      found: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      done: true,
      cursor: { queryIndex, page, perPage, limit, queries },
    };
  }

  const current = queries[queryIndex];
  const search = await github.searchRepositories(current.q, page, perPage);

  if (search.remaining < 3) {
    return {
      found: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      done: false,
      cursor: { queryIndex, page, perPage, limit, queries },
      runAfter: search.resetAt.toISOString(),
    };
  }

  const { data: category } = await db
    .from("template_categories")
    .select("id")
    .eq("slug", current.categorySlug)
    .maybeSingle();
  const { data: framework } = current.frameworkSlug
    ? await db.from("template_frameworks").select("id").eq("slug", current.frameworkSlug).maybeSingle()
    : { data: null };

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let errors = 0;

  for (const repo of search.data.items) {
    if (remaining !== null && inserted + updated >= remaining) break;
    if (repo.archived || repo.disabled) {
      skipped += 1;
      continue;
    }
    try {
      const result = await upsertGitHubRepo(repo, {
        sourceId: source.id,
        categoryId: category?.id ?? null,
        frameworkId: framework?.id ?? null,
        industry: current.industry,
        tags: [current.categorySlug, current.frameworkSlug ?? "unknown"].filter(Boolean) as string[],
      });
      if (result.inserted) inserted += 1;
      else updated += 1;
    } catch {
      errors += 1;
    }
  }

  const hitLimit = remaining !== null && inserted + updated >= remaining;
  const exhaustedPage = search.data.items.length < perPage || page >= 10;
  let nextQuery = queryIndex;
  let nextPage = page + 1;
  if (hitLimit) {
    nextQuery = queries.length;
    nextPage = page;
  } else if (exhaustedPage) {
    nextQuery += 1;
    nextPage = 1;
  }

  return {
    found: inserted + updated + skipped + errors,
    inserted,
    updated,
    skipped,
    errors,
    done: hitLimit || nextQuery >= queries.length,
    cursor: { queryIndex: nextQuery, page: nextPage, perPage, limit, queries },
  };
}
