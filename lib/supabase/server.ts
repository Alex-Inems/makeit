import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseAnonKey, supabasePublicUrl } from "@/lib/env/public";

export async function createServerSupabase() {
  const url = supabasePublicUrl();
  const anon = supabaseAnonKey();
  if (!url || !anon) {
    throw new Error("Supabase Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }
  const jar = await cookies();
  return createServerClient(url, anon, {
    cookies: {
      getAll() {
        return jar.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const cookie of cookiesToSet) {
            jar.set(cookie.name, cookie.value, cookie.options);
          }
        } catch {
          // Called from a Server Component — middleware/route handlers set cookies.
        }
      },
    },
  });
}
