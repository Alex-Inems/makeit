import { type NextRequest } from "next/server";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import { googleBounceResponse, readGoogleFinishTicket } from "@/lib/auth/google";
import { confirmMerchantAccountSaved } from "@/lib/auth/google-account";
import { shopIdAfterLogin } from "@/lib/auth/after-login";
import { shopCookie } from "@/lib/auth/session";
import { supabaseAuthConfigured } from "@/lib/env";
import { incomingHost } from "@/lib/shop/url";
import { createRouteSupabase } from "@/lib/supabase/route";

function fail(request: NextRequest, message: string) {
  const url = new URL("/dashboard/login", request.url);
  url.searchParams.set("error", message);
  return googleBounceResponse(`${url.pathname}${url.search}`);
}

export async function GET(request: NextRequest) {
  if (!supabaseAuthConfigured()) {
    return fail(request, "Google sign-in is not configured.");
  }

  const ticket = readGoogleFinishTicket(request.nextUrl.searchParams.get("ticket"));
  if (!ticket) {
    return fail(request, "Google sign-in expired. Try again.");
  }

  try {
    const host = incomingHost(request.headers);
    const response = googleBounceResponse(ticket.dest);
    const supabase = createRouteSupabase(request, response);
    const [saved, verified] = await Promise.all([
      confirmMerchantAccountSaved(ticket.accountId, ticket.email),
      supabase.auth.verifyOtp({ type: "magiclink", token_hash: ticket.hashedToken }),
    ]);
    if (verified.error || !verified.data.user) {
      return fail(request, verified.error?.message || "Could not finish Google sign-in.");
    }
    const shopId = await shopIdAfterLogin(saved.id);
    if (shopId) {
      response.cookies.set(SHOP_COOKIE, shopId, shopCookie(host));
    } else {
      response.cookies.set(SHOP_COOKIE, "", { ...shopCookie(host), maxAge: 0 });
    }
    return response;
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Google sign-in failed.";
    return fail(request, message);
  }
}
