import { supabaseAdmin } from "@/lib/supabase/admin";
import { screenshotKey, uploadPng } from "@/lib/r2/client";
import { captureSiteShots } from "@/lib/screenshots/capture";
import { landingAssessment } from "@/lib/templates/components";
import type { ProcessingJob, Template } from "@/lib/types/database";
import type { TickResult } from "./discover";

export async function runScreenshotTick(job: ProcessingJob): Promise<TickResult> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("templates")
    .select("*, template_screenshots(id, kind)")
    .not("homepage_url", "is", null)
    .order("created_at", { ascending: true })
    .limit(80);

  if (error) throw new Error(error.message);

  const next = ((data ?? []) as Array<Template & { template_screenshots?: Array<{ id: string; kind: string }> }>).find(
    (row) => {
      const kinds = new Set((row.template_screenshots ?? []).map((shot) => shot.kind));
      return Boolean(row.homepage_url) && !(kinds.has("desktop") && kinds.has("mobile"));
    },
  );

  if (!next?.homepage_url) {
    return {
      found: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      done: true,
      cursor: job.cursor,
    };
  }

  const capture = await captureSiteShots(next.homepage_url);
  if (!capture) {
    await db
      .from("templates")
      .update({
        metadata: { ...next.metadata, screenshot_checked: true, screenshot_error: "capture_failed" },
      })
      .eq("id", next.id);
    return {
      found: 1,
      inserted: 0,
      updated: 0,
      skipped: 1,
      errors: 1,
      done: false,
      cursor: job.cursor,
    };
  }

  const desktop = await uploadPng(screenshotKey(next.id, "desktop"), capture.desktop);
  const mobile = await uploadPng(screenshotKey(next.id, "mobile"), capture.mobile);

  await db.from("template_screenshots").delete().eq("template_id", next.id);
  await db.from("template_screenshots").insert([
    {
      template_id: next.id,
      kind: "desktop",
      url: desktop.url,
      storage_path: desktop.key,
      source: "r2",
    },
    {
      template_id: next.id,
      kind: "mobile",
      url: mobile.url,
      storage_path: mobile.key,
      source: "r2",
    },
  ]);

  const landing = landingAssessment(capture.components);
  if (capture.isLanding) landing.hasLandingPage = true;
  if (capture.isLanding && capture.components.length >= 3) landing.hasMajorComponents = true;

  await db.from("template_components").delete().eq("template_id", next.id);
  if (capture.components.length) {
    await db.from("template_components").insert(
      capture.components.map((item) => ({
        template_id: next.id,
        name: item.name,
        kind: item.kind,
        notes: item.notes ?? null,
        metadata: { source: item.source },
      })),
    );
  }

  await db
    .from("templates")
    .update({
      validation: {
        ...next.validation,
        previewable: true,
        screenshot_captured: true,
        has_landing_page: landing.hasLandingPage,
        has_major_components: landing.hasMajorComponents,
        major_components: landing.kinds,
        missing_components: landing.missing,
        checked_at: new Date().toISOString(),
      },
      metadata: { ...next.metadata, screenshot_checked: true, captured_url: capture.finalUrl },
    })
    .eq("id", next.id);

  return {
    found: 1,
    inserted: 2,
    updated: 0,
    skipped: 0,
    errors: 0,
    done: false,
    cursor: job.cursor,
  };
}
