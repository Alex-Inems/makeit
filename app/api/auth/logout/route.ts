import { NextResponse, type NextRequest } from "next/server";
import { ACCOUNT_COOKIE, ACCOUNT_HINT_COOKIE, ADMIN_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { sessionClearVariants, supabaseAuthCookieOptions } from "@/lib/auth/session";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { supabaseAuthConfigured } from "@/lib/env";
import { incomingHost } from "@/lib/shop/url";
import { createRouteSupabase } from "@/lib/supabase/route";

export async function POST(request: NextRequest) {
  const host = incomingHost(request.headers);
  const response = NextResponse.json({ ok: true });
  const variants = sessionClearVariants(host);
  for (const clear of variants) {
    response.cookies.set(ACCOUNT_COOKIE, "", clear);
    response.cookies.set(ACCOUNT_HINT_COOKIE, "", clear);
    response.cookies.set(ADMIN_COOKIE, "", clear);
    response.cookies.set(SHOP_COOKIE, "", clear);
    response.cookies.set(CUSTOMER_EMAIL_COOKIE, "", clear);
  }
  if (supabaseAuthConfigured()) {
    try {
      const supabase = createRouteSupabase(request, response);
      await supabase.auth.signOut();
    } catch {
      // Cookie clear below still drops the dashboard gate.
    }
  }
  const hostOnly = { path: "/", maxAge: 0 as const };
  const scoped = supabaseAuthCookieOptions(host, { maxAge: 0 });
  for (const cookie of request.cookies.getAll()) {
    if (!cookie.name.includes("-auth-token")) continue;
    response.cookies.set(cookie.name, "", hostOnly);
    response.cookies.set(cookie.name, "", scoped);
  }
  return response;
}
