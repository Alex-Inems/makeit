import { isAdmin, unauthorized } from "@/lib/auth/admin";
import { createJob } from "@/lib/jobs/create";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { JobType } from "@/lib/types/database";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("template_processing_jobs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ jobs: data });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await request.json()) as {
    type?: JobType;
    categorySlug?: string;
    frameworkSlug?: string;
    industry?: string;
    limit?: number | null;
    source?: "galleries" | "github";
  };
  const type = body.type ?? "discover";
  const job = await createJob({
    type,
    source: body.source,
    categorySlug: body.categorySlug,
    frameworkSlug: body.frameworkSlug,
    industry: body.industry,
    limit: body.limit,
  });
  return Response.json({ job });
}
