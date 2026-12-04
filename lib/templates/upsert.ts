import { supabaseAdmin } from "@/lib/supabase/admin";
import type { GitHubRepo } from "@/lib/github/client";
import type { Template } from "@/lib/types/database";
import { repoSlug } from "./slug";

function cleanHomepage(value: string | null | undefined) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `https://${trimmed}`;
}

export async function upsertGitHubRepo(
  repo: GitHubRepo,
  context: {
    sourceId: string;
    categoryId: string | null;
    frameworkId: string | null;
    industry: string | null;
    tags?: string[];
  },
) {
  const db = supabaseAdmin();
  const externalId = String(repo.id);
  const homepage = cleanHomepage(repo.homepage);
  const spdx = repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? repo.license.spdx_id : repo.license?.spdx_id ?? null;

  const licence = spdx
    ? (await db.from("template_licences").select("id, spdx_id").eq("spdx_id", spdx).maybeSingle()).data
    : null;

  const payload = {
    source_id: context.sourceId,
    external_id: externalId,
    slug: repoSlug(repo.full_name, repo.id),
    name: repo.name,
    description: repo.description,
    repo_url: repo.html_url,
    clone_url: repo.clone_url,
    homepage_url: homepage,
    default_branch: repo.default_branch,
    owner_login: repo.owner.login,
    owner_type: repo.owner.type,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    open_issues: repo.open_issues_count,
    topics: repo.topics ?? [],
    tags: context.tags ?? [],
    industry: context.industry,
    category_id: context.categoryId,
    framework_id: context.frameworkId,
    licence_id: licence?.id ?? null,
    licence_spdx: spdx,
    attribution: `${repo.full_name} — source ${repo.html_url}${spdx ? ` — licence ${spdx}` : " — licence not asserted"}`,
    is_fork: repo.fork,
    archived: repo.archived,
    github_created_at: repo.created_at,
    last_pushed_at: repo.pushed_at,
    metadata: {
      full_name: repo.full_name,
      parent: repo.parent?.full_name ?? null,
      disabled: repo.disabled ?? false,
    },
  };

  const existing = await db
    .from("templates")
    .select("id, status")
    .eq("source_id", context.sourceId)
    .eq("external_id", externalId)
    .maybeSingle();

  if (existing.data) {
    const { data, error } = await db
      .from("templates")
      .update(payload)
      .eq("id", existing.data.id)
      .select("*")
      .single();
    if (error) throw error;
    return { template: data as Template, inserted: false };
  }

  const { data, error } = await db
    .from("templates")
    .insert({ ...payload, status: "discovered" })
    .select("*")
    .single();

  if (error) throw error;
  return { template: data as Template, inserted: true };
}

export async function markDuplicate(id: string, duplicateOf: string, reason: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("templates")
    .update({
      status: "duplicate",
      duplicate_of: duplicateOf,
      review_notes: reason,
    })
    .eq("id", id);
  if (error) throw error;
}
