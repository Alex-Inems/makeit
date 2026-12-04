import { isAdmin, unauthorized } from "@/lib/auth/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const db = supabaseAdmin();
  const [categories, frameworks] = await Promise.all([
    db.from("template_categories").select("*").order("name"),
    db.from("template_frameworks").select("*").order("name"),
  ]);
  return Response.json({
    categories: categories.data ?? [],
    frameworks: frameworks.data ?? [],
  });
}
