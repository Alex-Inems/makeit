import { RateLimitError } from "@/lib/github/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { JobProgress, ProcessingJob } from "@/lib/types/database";
import { runDiscoverTick } from "./discover";
import { runInspectTick } from "./inspect";
import { runScreenshotTick } from "./screenshot";

function asJob(row: ProcessingJob): ProcessingJob {
  return {
    ...row,
    progress: {
      found: Number(row.progress?.found ?? 0),
      inserted: Number(row.progress?.inserted ?? 0),
      updated: Number(row.progress?.updated ?? 0),
      skipped: Number(row.progress?.skipped ?? 0),
      errors: Number(row.progress?.errors ?? 0),
    },
  };
}

export async function tickJobs() {
  const db = supabaseAdmin();
  const now = new Date().toISOString();
  const { data: jobRows, error } = await db
    .from("template_processing_jobs")
    .select("*")
    .eq("status", "running")
    .lte("run_after", now)
    .order("created_at", { ascending: true })
    .limit(1);

  if (error) throw new Error(error.message);
  const jobRow = jobRows?.[0];
  if (!jobRow) return { idle: true as const };

  const job = asJob(jobRow as ProcessingJob);

  await db
    .from("template_processing_jobs")
    .update({ heartbeat_at: now, started_at: job.started_at ?? now })
    .eq("id", job.id);

  try {
    const result =
      job.type === "discover"
        ? await runDiscoverTick(job)
        : job.type === "screenshot"
          ? await runScreenshotTick(job)
          : await runInspectTick(job);

    const progress: JobProgress = {
      found: job.progress.found + result.found,
      inserted: job.progress.inserted + result.inserted,
      updated: job.progress.updated + result.updated,
      skipped: job.progress.skipped + result.skipped,
      errors: job.progress.errors + result.errors,
    };

    await db
      .from("template_processing_jobs")
      .update({
        cursor: result.cursor as Record<string, unknown>,
        progress,
        error: null,
        attempts: 0,
        status: result.done ? "completed" : "running",
        finished_at: result.done ? new Date().toISOString() : null,
        run_after: result.runAfter ?? now,
        heartbeat_at: new Date().toISOString(),
      })
      .eq("id", job.id);

    return { idle: false as const, jobId: job.id, ...result, progress };
  } catch (error) {
    const retryAfter =
      error instanceof RateLimitError ? new Date(Date.now() + (error.retryAfterMs || 60_000)).toISOString() : null;
    const attempts = job.attempts + 1;
    const failed = attempts >= job.max_attempts && !retryAfter;
    await db
      .from("template_processing_jobs")
      .update({
        error:
          error instanceof Error
            ? error.message
            : error && typeof error === "object" && "message" in error
              ? String((error as { message: unknown }).message)
              : String(error),
        attempts,
        status: failed ? "failed" : "running",
        run_after: retryAfter ?? new Date(Date.now() + Math.min(60_000, 500 * 2 ** attempts)).toISOString(),
        finished_at: failed ? new Date().toISOString() : null,
        heartbeat_at: new Date().toISOString(),
      })
      .eq("id", job.id);
    return {
      idle: false as const,
      jobId: job.id,
      error:
        error instanceof Error
          ? error.message
          : error && typeof error === "object" && "message" in error
            ? String((error as { message: unknown }).message)
            : String(error),
      rateLimited: error instanceof RateLimitError,
    };
  }
}
