import { createGitHubClient, type GitHubContent } from "@/lib/github/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Template, TemplateValidation } from "@/lib/types/database";
import {
  LANDING_FILE_CANDIDATES,
  detectComponentsFromSource,
  landingAssessment,
  mergeComponents,
  type DetectedComponent,
} from "./components";
import { markDuplicate } from "./upsert";

const WEBSITE_FILES = new Set([
  "index.html",
  "index.htm",
  "package.json",
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "vite.config.ts",
  "vite.config.js",
  "astro.config.mjs",
  "gatsby-config.js",
  "nuxt.config.ts",
  "angular.json",
]);

const WEBSITE_DIRS = new Set(["app", "src", "public", "pages", "components"]);

function decodeFile(content?: string, encoding?: string) {
  if (!content) return "";
  if (encoding === "base64") return Buffer.from(content, "base64").toString("utf8");
  return content;
}

function detectFramework(fileNames: string[], pkg: string) {
  const joined = `${fileNames.join(" ")} ${pkg}`.toLowerCase();
  if (joined.includes('"next"') || fileNames.some((name) => name.startsWith("next.config"))) return "nextjs";
  if (joined.includes("tailwindcss")) return "tailwind";
  if (joined.includes("bootstrap")) return "bootstrap";
  if (joined.includes('"react"')) return "react";
  if (joined.includes('"vue"')) return "vue";
  if (fileNames.includes("index.html")) return "html-css";
  return "other";
}

function looksLikeWebsite(names: string[], pkg: string) {
  const hasMarker = names.some((name) => WEBSITE_FILES.has(name) || WEBSITE_DIRS.has(name));
  const pkgLooksWeb =
    /"(next|react|vite|gatsby|nuxt|astro|vue|svelte|@angular\/core)"/.test(pkg) ||
    pkg.includes("tailwindcss") ||
    pkg.includes("bootstrap");
  return hasMarker || pkgLooksWeb;
}

export async function inspectTemplate(template: Template) {
  const github = createGitHubClient();
  const owner = template.owner_login;
  const repo = template.name;
  const reasons: string[] = [];

  if (!owner) {
    reasons.push("Missing owner login");
    return finish(template, {
      accessible: false,
      has_website_source: false,
      has_project_structure: false,
      has_licence: Boolean(template.licence_spdx && template.licence_spdx !== "NOASSERTION"),
      previewable: false,
      executable: false,
      reasons,
    });
  }

  let accessible = true;
  let contents: GitHubContent[] = [];
  try {
    const repoRes = await github.getRepo(owner, repo);
    accessible = !repoRes.data.archived && !repoRes.data.disabled;
    if (!accessible) reasons.push("Repository is archived or disabled");
  } catch {
    accessible = false;
    reasons.push("Repository is not accessible");
  }

  try {
    contents = (await github.getContents(owner, repo)).data ?? [];
  } catch {
    reasons.push("Could not list repository contents");
  }

  const names = contents.map((entry) => entry.name);
  let pkg = "";
  if (names.includes("package.json")) {
    const file = await github.getFile(owner, repo, "package.json");
    pkg = decodeFile(file?.data.content, file?.data.encoding);
  }

  const hasWebsite = looksLikeWebsite(names, pkg);
  const hasStructure = names.some((name) => WEBSITE_FILES.has(name) || WEBSITE_DIRS.has(name));
  if (!hasWebsite) reasons.push("No website source markers found");
  if (!hasStructure) reasons.push("Project structure is not a typical website template");

  const licenseRes = await github.getLicense(owner, repo);
  const spdx =
    licenseRes?.data.license?.spdx_id ??
    (names.some((name) => /^licen[cs]e/i.test(name)) ? "OTHER" : "NOASSERTION");
  const hasLicence = Boolean(spdx && spdx !== "NOASSERTION");
  if (!hasLicence) reasons.push("No usable licence asserted — treat as all-rights-reserved");

  const db = supabaseAdmin();
  const sourceComponents: DetectedComponent[] = [];
  for (const filePath of LANDING_FILE_CANDIDATES) {
    const top = filePath.split("/")[0];
    if (!names.includes(top)) continue;
    try {
      const file = await github.getFile(owner, repo, filePath);
      const content = decodeFile(file?.data.content, file?.data.encoding);
      if (!content) continue;
      sourceComponents.push(...detectComponentsFromSource(content, filePath));
    } catch {
      /* optional path */
    }
  }

  const components = mergeComponents([sourceComponents]);
  const landing = landingAssessment(components);
  if (!landing.hasLandingPage) reasons.push("No landing page detected in source");
  if (!landing.hasMajorComponents) {
    reasons.push(
      landing.missing.length
        ? `Missing major components: ${landing.missing.join(", ")}`
        : "Landing page is missing required sections",
    );
  }

  await db.from("template_components").delete().eq("template_id", template.id);
  if (components.length) {
    await db.from("template_components").insert(
      components.map((item) => ({
        template_id: template.id,
        name: item.name,
        kind: item.kind,
        path: item.path ?? null,
        notes: item.notes ?? null,
        metadata: { source: item.source },
      })),
    );
  }

  const previewable = Boolean(template.homepage_url && /^https?:\/\//.test(template.homepage_url));
  if (!previewable) reasons.push("No public live preview URL");
  if (spdx) {
    const licence = (await db.from("template_licences").select("id, spdx_id").eq("spdx_id", spdx).maybeSingle()).data;
    await db
      .from("templates")
      .update({
        licence_id: licence?.id ?? null,
        licence_spdx: spdx,
        attribution: `${owner}/${repo} — source ${template.repo_url} — licence ${spdx}`,
      })
      .eq("id", template.id);
  }

  const frameworkSlug = detectFramework(names, pkg);
  const framework = (await db.from("template_frameworks").select("id").eq("slug", frameworkSlug).maybeSingle()).data;
  if (framework?.id) {
    await db.from("templates").update({ framework_id: framework.id, language: template.language }).eq("id", template.id);
  }

  const duplicate = await findDuplicate(template);
  if (duplicate) {
    await markDuplicate(template.id, duplicate, "Same homepage or parent repository already collected");
  }

  const executable = hasWebsite && hasStructure && accessible;
  return finish(template, {
    accessible,
    has_website_source: hasWebsite,
    has_project_structure: hasStructure,
    has_licence: hasLicence,
    licence_spdx: spdx,
    previewable,
    executable,
    has_landing_page: landing.hasLandingPage,
    has_major_components: landing.hasMajorComponents,
    major_components: landing.kinds,
    missing_components: landing.missing,
    screenshot_captured: false,
    preview_source: null,
    duplicate: Boolean(duplicate),
    reasons,
    files: names.slice(0, 40),
    checked_at: new Date().toISOString(),
  });
}

async function findDuplicate(template: Template) {
  const db = supabaseAdmin();
  if (template.homepage_url) {
    const { data } = await db
      .from("templates")
      .select("id")
      .eq("homepage_url", template.homepage_url)
      .neq("id", template.id)
      .limit(1)
      .maybeSingle();
    if (data?.id) return data.id;
  }
  const parent = typeof template.metadata.parent === "string" ? template.metadata.parent : null;
  if (parent) {
    const { data } = await db
      .from("templates")
      .select("id")
      .contains("metadata", { full_name: parent })
      .limit(1)
      .maybeSingle();
    if (data?.id) return data.id;
  }
  return null;
}

async function finish(template: Template, validation: TemplateValidation) {
  const db = supabaseAdmin();
  const ok =
    validation.accessible &&
    validation.has_website_source &&
    validation.has_project_structure &&
    validation.has_landing_page &&
    validation.has_major_components &&
    !validation.duplicate;
  const status = validation.duplicate ? "duplicate" : ok ? "validated" : "rejected";
  const score =
    Number(validation.accessible) * 10 +
    Number(validation.has_website_source) * 15 +
    Number(validation.has_project_structure) * 10 +
    Number(validation.has_licence) * 15 +
    Number(validation.previewable) * 10 +
    Number(validation.has_landing_page) * 20 +
    Number(validation.has_major_components) * 20;

  const { data, error } = await db
    .from("templates")
    .update({
      validation,
      status,
      quality_score: score,
    })
    .eq("id", template.id)
    .select("*")
    .single();
  if (error) throw error;
  return data as Template;
}
