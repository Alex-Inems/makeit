export type TemplateStatus =
  | "discovered"
  | "inspecting"
  | "validated"
  | "rejected"
  | "approved"
  | "duplicate";

export type JobType = "discover" | "inspect" | "validate" | "screenshot";
export type JobStatus = "queued" | "running" | "paused" | "completed" | "failed" | "cancelled";
export type LicenceReuse =
  | "unknown"
  | "permissive"
  | "copyleft"
  | "non_commercial"
  | "proprietary"
  | "none_found";

export type TemplateSource = {
  id: string;
  slug: string;
  name: string;
  adapter: string;
  config: Record<string, unknown>;
  created_at: string;
};

export type TemplateCategory = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  industry: string | null;
  search_queries: string[];
  created_at: string;
};

export type TemplateFramework = {
  id: string;
  slug: string;
  name: string;
  detect_hints: string[];
  created_at: string;
};

export type TemplateLicence = {
  id: string;
  spdx_id: string;
  name: string;
  url: string | null;
  reuse_class: LicenceReuse;
  allows_commercial: boolean | null;
  requires_attribution: boolean;
  notes: string | null;
  created_at: string;
};

export type TemplateValidation = {
  accessible?: boolean;
  has_website_source?: boolean;
  has_project_structure?: boolean;
  has_licence?: boolean;
  licence_spdx?: string | null;
  previewable?: boolean;
  executable?: boolean;
  has_landing_page?: boolean;
  has_major_components?: boolean;
  major_components?: string[];
  missing_components?: string[];
  screenshot_captured?: boolean;
  preview_source?: string | null;
  duplicate?: boolean;
  reasons?: string[];
  files?: string[];
  checked_at?: string;
};

export type Template = {
  id: string;
  source_id: string;
  external_id: string;
  slug: string;
  name: string;
  description: string | null;
  repo_url: string;
  clone_url: string | null;
  homepage_url: string | null;
  default_branch: string | null;
  owner_login: string | null;
  owner_type: string | null;
  language: string | null;
  stars: number;
  forks: number;
  open_issues: number;
  topics: string[];
  tags: string[];
  industry: string | null;
  category_id: string | null;
  framework_id: string | null;
  licence_id: string | null;
  licence_spdx: string | null;
  attribution: string | null;
  status: TemplateStatus;
  quality_score: number | null;
  duplicate_of: string | null;
  is_fork: boolean;
  archived: boolean;
  github_created_at: string | null;
  last_pushed_at: string | null;
  validation: TemplateValidation;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  review_notes: string | null;
};

export type TemplateScreenshot = {
  id: string;
  template_id: string;
  kind: string;
  url: string | null;
  storage_path: string | null;
  source: string;
  captured_at: string;
};

export type TemplateComponent = {
  id: string;
  template_id: string;
  name: string;
  kind: string | null;
  path: string | null;
  notes: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type JobProgress = {
  found: number;
  inserted: number;
  updated: number;
  skipped: number;
  errors: number;
};

export type DiscoverCursor = {
  adapter?: "github" | "galleries";
  queryIndex: number;
  page: number;
  perPage: number;
  limit?: number | null;
  queries: Array<{
    q: string;
    categorySlug: string;
    frameworkSlug: string | null;
    industry: string | null;
  }>;
};

export type ProcessingJob = {
  id: string;
  type: JobType;
  status: JobStatus;
  source_id: string | null;
  category_id: string | null;
  framework_id: string | null;
  query: string | null;
  cursor: DiscoverCursor | Record<string, unknown>;
  progress: JobProgress;
  error: string | null;
  attempts: number;
  max_attempts: number;
  run_after: string;
  started_at: string | null;
  finished_at: string | null;
  heartbeat_at: string | null;
  created_at: string;
};

export type TemplateRow = Template & {
  template_categories: Pick<TemplateCategory, "slug" | "name"> | null;
  template_frameworks: Pick<TemplateFramework, "slug" | "name"> | null;
  template_licences: Pick<TemplateLicence, "spdx_id" | "name" | "reuse_class" | "allows_commercial"> | null;
};
