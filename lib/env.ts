import "server-only";

export {
  supabaseAnonKey,
  supabaseAuthConfigured,
  supabasePublicUrl,
} from "@/lib/env/public";

const COMMERCE_ENV = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_SECRET"] as const;
const PIPELINE_ENV = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_PUBLIC_BASE_URL",
] as const;

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

function missing(names: readonly string[]) {
  return names.filter((name) => !process.env[name]?.trim());
}

export function githubToken() {
  return required("GITHUB_TOKEN");
}

export function r2AccountId() {
  return required("R2_ACCOUNT_ID");
}

export function r2AccessKeyId() {
  return required("R2_ACCESS_KEY_ID");
}

export function r2SecretAccessKey() {
  return required("R2_SECRET_ACCESS_KEY");
}

export function r2Bucket() {
  return required("R2_BUCKET_NAME");
}

export function r2PublicBaseUrl() {
  return required("R2_PUBLIC_BASE_URL");
}

export function supabaseUrl() {
  const value = required("SUPABASE_URL");
  try {
    return new URL(value).origin;
  } catch {
    throw new Error("SUPABASE_URL must be a valid https://YOUR_PROJECT.supabase.co URL");
  }
}

export function supabaseServiceKey() {
  return required("SUPABASE_SERVICE_ROLE_KEY");
}

export function adminSecret() {
  return required("ADMIN_SECRET");
}

export function xaiApiKey() {
  return process.env.XAI_API_KEY?.trim() || "";
}

export function isConfigured() {
  return missingEnv().length === 0;
}

/** Env required to run admin, signup, and storefronts. */
export function missingEnv() {
  return missing(COMMERCE_ENV);
}

/** Env required for the design-gallery screenshot pipeline. */
export function missingPipelineEnv() {
  return missing(PIPELINE_ENV);
}

/** Public health booleans — never return secret names to anonymous clients. */
export function healthStatus() {
  return {
    ok: missingEnv().length === 0,
    commerce: missingEnv().length === 0,
    pipeline: missingPipelineEnv().length === 0,
    auth: Boolean(
      (process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim()) &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
    ),
    domains: Boolean(
      (process.env.VERCEL_TOKEN?.trim() || process.env.VERCEL_API_TOKEN?.trim()) &&
        (process.env.VERCEL_PROJECT_ID?.trim() || process.env.VERCEL_PROJECT_ID_OR_NAME?.trim()),
    ),
  };
}
