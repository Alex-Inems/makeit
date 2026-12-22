import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAuthCookieOptions } from "@/lib/auth/session";
import { supabaseAnonKey, supabasePublicUrl } from "@/lib/env/public";
import { incomingHost } from "@/lib/shop/url";

export function createRouteSupabase(request: NextRequest, response: NextResponse) {
  const url = supabasePublicUrl();
  const anon = supabaseAnonKey();
  if (!url || !anon) {
    throw new Error("Supabase Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }
  const host = incomingHost(request.headers);
  return createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const cookie of cookiesToSet) {
          request.cookies.set(cookie.name, cookie.value);
          response.cookies.set(cookie.name, cookie.value, supabaseAuthCookieOptions(host, cookie.options));
        }
      },
    },
  });
}

export function copyResponseCookies(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    const { name, value, ...options } = cookie;
    to.cookies.set(name, value, options);
  }
}
