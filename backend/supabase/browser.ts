"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabasePublicUrl } from "@/lib/env/public";

export function createBrowserSupabase() {
  const url = supabasePublicUrl();
  const anon = supabaseAnonKey();
  if (!url || !anon) {
    throw new Error("Supabase Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }
  return createBrowserClient(url, anon);
}
