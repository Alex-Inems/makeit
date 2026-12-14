/** Client-safe env helpers. Never put secrets here. */

export function supabaseAnonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
}

export function supabasePublicUrl() {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim() || "";
  if (!value) return "";
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

export function supabaseAuthConfigured() {
  return Boolean(supabasePublicUrl() && supabaseAnonKey());
}
