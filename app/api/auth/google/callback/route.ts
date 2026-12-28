import { type NextRequest } from "next/server";
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  clearGoogleCookieOptions,
  exchangeGoogleCode,
  googleAuthConfigured,
  googleBounceResponse,
  readGoogleOAuthState,
  safeGoogleNext,
  signGoogleFinishTicket,
} from "@/lib/auth/google";
import { destinationAfterLogin } from "@/lib/auth/after-login";
import { confirmMerchantAccountSaved, createGoogleAuthSession, ensureGoogleAuthUser } from "@/lib/auth/google-account";
import { supabaseAuthConfigured } from "@/lib/env";

function fail(request: NextRequest, message: string) {
  const packed = readGoogleOAuthState(request.nextUrl.searchParams.get("state"));
  const next = safeGoogleNext(packed?.next || request.cookies.get(GOOGLE_NEXT_COOKIE)?.value);
  const dest = packed?.intent === "signup" || next.startsWith("/dashboard/signup") ? "/dashboard/signup" : "/dashboard/login";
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
  const packed = readGoogleOAuthState(state);
  const expectedState = request.cookies.get(GOOGLE_STATE_COOKIE)?.value || "";
  const verifier = packed?.verifier || request.cookies.get(GOOGLE_VERIFIER_COOKIE)?.value || "";
  const stateOk = Boolean(packed) || Boolean(expectedState && state === expectedState);
  if (!code || !state || !stateOk || !verifier) {
    return fail(request, "Google sign-in expired. Try again.");
  }

  try {
    const profile = await exchangeGoogleCode({ request, code, verifier });
    const nextCookie = safeGoogleNext(packed?.next || request.cookies.get(GOOGLE_NEXT_COOKIE)?.value);
    const intent = packed?.intent || (nextCookie.startsWith("/dashboard/signup") ? "signup" : "login");
    const { account } = await ensureGoogleAuthUser({
      email: profile.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      intent,
    });
    const saved = await confirmMerchantAccountSaved(account.id, profile.email);
    const hashedToken = await createGoogleAuthSession(profile.email);
    const dest = await destinationAfterLogin(saved.id, nextCookie);
    const ticket = signGoogleFinishTicket({
      hashedToken,
      dest,
      accountId: saved.id,
      email: saved.email,
    });
    const response = googleBounceResponse(`/api/auth/google/finish?ticket=${encodeURIComponent(ticket)}`);
    clearGoogleCookies(request, response);
    return response;
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Google sign-in failed.";
    return fail(request, message);
  }
}
