import { filterQueries } from "@/lib/github/queries";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { DiscoverCursor, JobType } from "@/lib/types/database";

export async function createJob(input: {
  type: JobType;
  source?: "galleries" | "github" | null;
  categorySlug?: string | null;
  frameworkSlug?: string | null;
  industry?: string | null;
  limit?: number | null;
}) {
  const db = supabaseAdmin();
  const sourceSlug = input.source === "github" ? "github" : "design-galleries";
  const { data: source } = await db.from("template_sources").select("id").eq("slug", sourceSlug).maybeSingle();
  const { data: category } = input.categorySlug
    ? await db.from("template_categories").select("id").eq("slug", input.categorySlug).maybeSingle()
    : { data: null };
  const { data: framework } = input.frameworkSlug
    ? await db.from("template_frameworks").select("id").eq("slug", input.frameworkSlug).maybeSingle()
    : { data: null };

  const queries = filterQueries({
    categorySlug: input.categorySlug,
    frameworkSlug: input.frameworkSlug,
    industry: input.industry,
  }).map((item) => ({
    q: item.q,
    categorySlug: item.categorySlug,
    frameworkSlug: item.frameworkSlug,
    industry: item.industry,
  }));

  const limit =
    typeof input.limit === "number" && Number.isFinite(input.limit) && input.limit > 0
      ? Math.min(Math.floor(input.limit), 5000)
      : null;

  const cursor: DiscoverCursor =
    sourceSlug === "design-galleries"
      ? {
          adapter: "galleries",
          queryIndex: 0,
          page: 1,
          perPage: 20,
          limit: limit ?? 2000,
          queries: [],
        }
      : {
          adapter: "github",
          queryIndex: 0,
          page: 1,
          perPage: 30,
          limit,
          queries,
        };

  const { data, error } = await db
    .from("template_processing_jobs")
    .insert({
      type: input.type,
      status: "running",
      source_id: source?.id ?? null,
      category_id: category?.id ?? null,
      framework_id: framework?.id ?? null,
      query: input.categorySlug ?? input.industry ?? (sourceSlug === "design-galleries" ? "land-book" : input.type),
      cursor: input.type === "discover" ? cursor : {},
      started_at: new Date().toISOString(),
      heartbeat_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function setJobStatus(id: string, status: "paused" | "running" | "cancelled") {
  const db = supabaseAdmin();
  const patch: Record<string, unknown> = { status };
  if (status === "running") patch.run_after = new Date().toISOString();
  if (status === "cancelled") patch.finished_at = new Date().toISOString();
  const { error } = await db.from("template_processing_jobs").update(patch).eq("id", id);
  if (error) throw error;
}
