import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseServiceKey, supabaseUrl } from "@/lib/env";

let cached: SupabaseClient | null = null;
let cachedUrl: string | null = null;

export function supabaseAdmin() {
  const url = supabaseUrl();
  if (cached && cachedUrl === url) return cached;
  cached = createClient(url, supabaseServiceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  cachedUrl = url;
  return cached;
}
