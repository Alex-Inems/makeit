import { isAdmin, unauthorized } from "@/lib/auth/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const db = supabaseAdmin();
  const [{ count: total }, { count: approved }, { count: rejected }, { count: duplicates }, { data: jobs }] =
    await Promise.all([
      db.from("templates").select("*", { count: "exact", head: true }),
      db.from("templates").select("*", { count: "exact", head: true }).eq("status", "approved"),
      db.from("templates").select("*", { count: "exact", head: true }).eq("status", "rejected"),
      db.from("templates").select("*", { count: "exact", head: true }).eq("status", "duplicate"),
      db
        .from("template_processing_jobs")
        .select("id,status,type")
        .in("status", ["running", "queued", "paused"]),
    ]);

  return Response.json({
    total: total ?? 0,
    approved: approved ?? 0,
    rejected: rejected ?? 0,
    duplicates: duplicates ?? 0,
    activeJobs: jobs ?? [],
    target: 2000,
  });
}
