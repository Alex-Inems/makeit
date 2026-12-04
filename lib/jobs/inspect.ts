import { supabaseAdmin } from "@/lib/supabase/admin";
import type { ProcessingJob, Template } from "@/lib/types/database";
import { inspectTemplate } from "@/lib/templates/validate";
import type { TickResult } from "./discover";

export async function runInspectTick(job: ProcessingJob): Promise<TickResult> {
  const db = supabaseAdmin();
  const cursor = (job.cursor as { offset?: number }) ?? {};
  const { data, error } = await db
    .from("templates")
    .select("*")
    .in("status", ["discovered", "inspecting"])
    .order("created_at", { ascending: true })
    .limit(1);

  if (error) throw new Error(error.message);
  if (!data?.length) {
    return {
      found: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      done: true,
      cursor: { offset: cursor.offset ?? 0 },
    };
  }

  let updated = 0;
  let errors = 0;
  for (const row of data as Template[]) {
    await db.from("templates").update({ status: "inspecting" }).eq("id", row.id);
    try {
      await inspectTemplate(row);
      updated += 1;
    } catch (inspectError) {
      errors += 1;
      const message =
        inspectError instanceof Error
          ? inspectError.message
          : inspectError && typeof inspectError === "object" && "message" in inspectError
            ? String((inspectError as { message: unknown }).message)
            : String(inspectError);
      await db
        .from("templates")
        .update({ status: "discovered", review_notes: message.slice(0, 500) })
        .eq("id", row.id);
    }
  }

  return {
    found: data.length,
    inserted: 0,
    updated,
    skipped: 0,
    errors,
    done: false,
    cursor: { offset: (cursor.offset ?? 0) + data.length },
  };
}
