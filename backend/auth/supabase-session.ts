import type { NextRequest } from "next/server";

/** True when the request carries a Supabase SSR auth cookie. */
export function hasSupabaseAuthCookie(
  cookieList: Array<{ name: string; value: string }> | { getAll(): Array<{ name: string; value: string }> },
) {
  const all = Array.isArray(cookieList) ? cookieList : cookieList.getAll();
  return all.some((cookie) => cookie.name.includes("-auth-token") && Boolean(cookie.value));
}

export function hasSupabaseAuthRequest(request: NextRequest) {
  return hasSupabaseAuthCookie(request.cookies);
}
