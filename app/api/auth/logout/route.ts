import { NextResponse, type NextRequest } from "next/server";
import { ACCOUNT_COOKIE, ADMIN_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { supabaseAuthConfigured } from "@/lib/env";
import { createRouteSupabase } from "@/lib/supabase/route";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCOUNT_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(SHOP_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(CUSTOMER_EMAIL_COOKIE, "", { path: "/", maxAge: 0 });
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
