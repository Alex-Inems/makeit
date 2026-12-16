import { NextResponse, type NextRequest } from "next/server";
import { ACCOUNT_COOKIE, ADMIN_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { clearedSessionCookies } from "@/lib/auth/session";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { supabaseAuthConfigured } from "@/lib/env";
import { createRouteSupabase } from "@/lib/supabase/route";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  const clear = clearedSessionCookies();
  response.cookies.set(ACCOUNT_COOKIE, "", clear);
  response.cookies.set(ADMIN_COOKIE, "", clear);
  response.cookies.set(SHOP_COOKIE, "", clear);
  response.cookies.set(CUSTOMER_EMAIL_COOKIE, "", clear);
  if (supabaseAuthConfigured()) {
    try {
      const supabase = createRouteSupabase(request, response);
      await supabase.auth.signOut();
    } catch {
      // Cookie clear above is enough for dashboard gate.
    }
  }
  return response;
}
