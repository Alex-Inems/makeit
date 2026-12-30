import { NextResponse, type NextRequest } from "next/server";
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  createGooglePkce,
  googleAuthConfigured,
  googleAuthorizeUrl,
  googleBounceResponse,
  googleCookieOptions,
  safeGoogleNext,
  signGoogleOAuthState,
} from "@/lib/auth/google";
import { supabaseAuthConfigured } from "@/lib/env";

export async function GET(request: NextRequest) {
  const signup = request.nextUrl.searchParams.get("from") === "signup";
  const { WAITLIST_LAUNCH, WAITLIST_PATH } = await import("@/lib/platform/waitlist-launch");
  if (WAITLIST_LAUNCH && signup) {
    return NextResponse.redirect(new URL(WAITLIST_PATH, request.url));
  }
  const from = signup ? "/dashboard/signup" : "/dashboard/login";
  if (!supabaseAuthConfigured() || !googleAuthConfigured()) {
    const url = new URL(from, request.url);
    url.searchParams.set("error", "Google sign-in is not configured.");
    return NextResponse.redirect(url);
  }

  const pkce = createGooglePkce();
  const next = safeGoogleNext(request.nextUrl.searchParams.get("next")) || from;
  const intent = from === "/dashboard/signup" ? "signup" : "login";
  const state = signGoogleOAuthState({ verifier: pkce.verifier, next, intent });
  const response = googleBounceResponse(
    googleAuthorizeUrl({ request, state, challenge: pkce.challenge }).toString(),
  );
  const cookie = googleCookieOptions(request);
  response.cookies.set(GOOGLE_STATE_COOKIE, state, cookie);
  response.cookies.set(GOOGLE_VERIFIER_COOKIE, pkce.verifier, cookie);
  response.cookies.set(GOOGLE_NEXT_COOKIE, next, cookie);
  return response;
}
