import { deleteObject } from "@/lib/r2/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function promoteTemplatePreview(_templateId: string) {
  // Screenshots already live in R2; approval keeps those object URLs.
}

export async function discardTemplatePreview(templateId: string) {
  const db = supabaseAdmin();
  const { data } = await db.from("template_screenshots").select("storage_path").eq("template_id", templateId);
  for (const row of data ?? []) {
    if (row.storage_path) {
      await deleteObject(row.storage_path).catch(() => undefined);
    }
  }
  await db.from("template_screenshots").delete().eq("template_id", templateId);
}
