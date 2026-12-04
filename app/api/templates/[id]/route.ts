import { isAdmin, unauthorized } from "@/lib/auth/admin";
import { discardTemplatePreview, promoteTemplatePreview } from "@/lib/screenshots/lifecycle";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { TemplateStatus } from "@/lib/types/database";

export async function GET(_request: Request, context: RouteContext<"/api/templates/[id]">) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await context.params;
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("templates")
    .select(
      "*, template_categories(*), template_frameworks(*), template_licences(*), template_screenshots(*), template_components(*)",
    )
    .eq("id", id)
    .single();
  if (error) return Response.json({ error: error.message }, { status: 404 });
  return Response.json({ template: data });
}

export async function PATCH(request: Request, context: RouteContext<"/api/templates/[id]">) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await context.params;
  const body = (await request.json()) as { status?: TemplateStatus; review_notes?: string };
  const db = supabaseAdmin();
  const patch: Record<string, unknown> = {};
  if (body.status) patch.status = body.status;
  if (body.review_notes !== undefined) patch.review_notes = body.review_notes;
  if (body.status === "approved" || body.status === "rejected") {
    patch.reviewed_at = new Date().toISOString();
  }
  const { data, error } = await db.from("templates").update(patch).eq("id", id).select("*").single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (body.status === "approved") await promoteTemplatePreview(id);
  if (body.status === "rejected") await discardTemplatePreview(id);
  return Response.json({ template: data });
}
