import { isAdmin, unauthorized } from "@/lib/auth/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const url = new URL(request.url);
  const industry = url.searchParams.get("industry");
  const framework = url.searchParams.get("framework");
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q");
  const duplicates = url.searchParams.get("duplicates");

  const db = supabaseAdmin();
  let query = db
    .from("templates")
    .select(
      "*, template_categories(slug,name), template_frameworks(slug,name), template_licences(spdx_id,name,reuse_class,allows_commercial), template_screenshots(id,url,kind,captured_at)",
    )
    .order("stars", { ascending: false })
    .limit(100);

  if (industry) query = query.eq("industry", industry);
  if (status) query = query.eq("status", status);
  if (duplicates === "1") query = query.eq("status", "duplicate");
  if (framework) {
    const { data: fw } = await db.from("template_frameworks").select("id").eq("slug", framework).maybeSingle();
    if (fw?.id) query = query.eq("framework_id", fw.id);
  }
  if (q) query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,repo_url.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ templates: data });
}
