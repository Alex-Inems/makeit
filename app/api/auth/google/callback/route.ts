import { type NextRequest } from "next/server";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  clearGoogleCookieOptions,
  exchangeGoogleCode,
  googleAuthConfigured,
  googleBounceResponse,
  safeGoogleNext,
} from "@/lib/auth/google";
import { destinationAfterLogin, shopIdAfterLogin } from "@/lib/auth/after-login";
import { createGoogleAuthSession, ensureGoogleAuthUser } from "@/lib/auth/google-account";
import { shopCookie } from "@/lib/auth/session";
import { supabaseAuthConfigured } from "@/lib/env";
import { incomingHost } from "@/lib/shop/url";
import { createRouteSupabase } from "@/lib/supabase/route";

function fail(request: NextRequest, message: string) {
  const next = safeGoogleNext(request.cookies.get(GOOGLE_NEXT_COOKIE)?.value);
  const dest = next.startsWith("/dashboard/signup") ? "/dashboard/signup" : "/dashboard/login";
  const url = new URL(dest, request.url);
  url.searchParams.set("error", message);
  const response = googleBounceResponse(`${url.pathname}${url.search}`);
  clearGoogleCookies(request, response);
  return response;
}

function clearGoogleCookies(request: NextRequest, response: ReturnType<typeof googleBounceResponse>) {
  const clear = clearGoogleCookieOptions(request);
  response.cookies.set(GOOGLE_STATE_COOKIE, "", clear);
  response.cookies.set(GOOGLE_VERIFIER_COOKIE, "", clear);
  response.cookies.set(GOOGLE_NEXT_COOKIE, "", clear);
}

export async function GET(request: NextRequest) {
  if (!supabaseAuthConfigured() || !googleAuthConfigured()) {
    return fail(request, "Google sign-in is not configured.");
  }

  const error = request.nextUrl.searchParams.get("error");
  if (error) {
    return fail(request, error === "access_denied" ? "Google sign-in was cancelled." : "Google sign-in failed.");
  }

  const code = request.nextUrl.searchParams.get("code") || "";
  const state = request.nextUrl.searchParams.get("state") || "";
  const expectedState = request.cookies.get(GOOGLE_STATE_COOKIE)?.value || "";
  const verifier = request.cookies.get(GOOGLE_VERIFIER_COOKIE)?.value || "";
  if (!code || !state || !expectedState || state !== expectedState || !verifier) {
    return fail(request, "Google sign-in expired. Try again.");
  }

  try {
    const profile = await exchangeGoogleCode({ request, code, verifier });
    const nextCookie = safeGoogleNext(request.cookies.get(GOOGLE_NEXT_COOKIE)?.value);
    const intent = nextCookie.startsWith("/dashboard/signup") ? "signup" : "login";
    const { account } = await ensureGoogleAuthUser({
      email: profile.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      intent,
    });
    const hashedToken = await createGoogleAuthSession(profile.email);
    const shopId = await shopIdAfterLogin(account.id);
    const dest = await destinationAfterLogin(account.id, nextCookie);
    const host = incomingHost(request.headers);
    const response = googleBounceResponse(dest);
    const supabase = createRouteSupabase(request, response);
    const verified = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: hashedToken });
    if (verified.error || !verified.data.user) {
      return fail(request, verified.error?.message || "Could not finish Google sign-in.");
    }
    if (shopId) {
      response.cookies.set(SHOP_COOKIE, shopId, shopCookie(host));
    } else {
      response.cookies.set(SHOP_COOKIE, "", { ...shopCookie(host), maxAge: 0 });
    }
    clearGoogleCookies(request, response);
    return response;
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Google sign-in failed.";
    return fail(request, message);
  }
}
