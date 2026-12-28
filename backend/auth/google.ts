import "server-only";

import { createHash, createPublicKey, createVerify, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAuthCookieOptions } from "@/lib/auth/session";
import { canonicalPublicOrigin, configuredAppDomain, hostnameOf, incomingHost, isLocalHostname } from "@/lib/shop/url";

const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_SCOPES = "openid email profile";

export const GOOGLE_STATE_COOKIE = "yangaa_google_state";
export const GOOGLE_VERIFIER_COOKIE = "yangaa_google_verifier";
export const GOOGLE_NEXT_COOKIE = "yangaa_google_next";

type GoogleJwk = { kid?: string; kty?: string; n?: string; e?: string; alg?: string; use?: string };

type GoogleIdPayload = {
  iss?: string;
  aud?: string | string[];
  exp?: number;
  email?: string;
  email_verified?: boolean | string;
  given_name?: string;
  family_name?: string;
  name?: string;
  sub?: string;
};

let jwksCache: { keys: GoogleJwk[]; expiresAt: number } | null = null;

function envValue(...names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return "";
}

export function googleClientId() {
  return envValue("GOOGLE_CLIENT_ID", "google_client_id");
}

export function googleClientSecret() {
  return envValue("GOOGLE_CLIENT_SECRET", "google_client_secret");
}

export function googleAuthConfigured() {
  return Boolean(googleClientId() && googleClientSecret());
}

export function googleRedirectUri(request: NextRequest) {
  const host = incomingHost(request.headers);
  const hostname = hostnameOf(host);
  if (isLocalHostname(hostname)) {
    const proto = request.nextUrl.protocol === "https:" ? "https" : "http";
    return `${proto}://${host}/api/auth/google/callback`;
  }
  const proto = request.headers.get("x-forwarded-proto") || (request.nextUrl.protocol === "https:" ? "https" : "http");
  const requestOrigin = `${proto}://${host}`;
  const apex = configuredAppDomain();
  if (apex && (hostname === apex || hostname === `www.${apex}`)) {
    return `${canonicalPublicOrigin(requestOrigin)}/api/auth/google/callback`;
  }
  const configured = envValue("GOOGLE_REDIRECT_URI", "google_redirect_uri");
  if (configured) return configured;
  return `${canonicalPublicOrigin(requestOrigin)}/api/auth/google/callback`;
}

export function googleCookieOptions(request: NextRequest) {
  const host = incomingHost(request.headers);
  return supabaseAuthCookieOptions(host, {
    httpOnly: true,
    maxAge: 60 * 10,
  });
}

export function clearGoogleCookieOptions(request: NextRequest) {
  const host = incomingHost(request.headers);
  return supabaseAuthCookieOptions(host, { maxAge: 0 });
}

export function safeGoogleNext(value: string | null | undefined) {
  const next = String(value || "").trim();
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("://")) return "";
  return next;
}

/** Safari drops Set-Cookie on 302/307, especially after Google returns to the site. */
export function googleBounceResponse(target: string) {
  const dest = String(target || "/dashboard");
  const href = dest.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Yangaa</title><style>html,body{margin:0;min-height:100%;background:#f7f7f5}</style></head><body><script>location.replace(${JSON.stringify(dest)})</script><noscript><p><a href="${href}">Continue</a></p></noscript></body></html>`;
  return new NextResponse(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

export function createGooglePkce() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(24).toString("base64url");
  return { verifier, challenge, state };
}

export function googleAuthorizeUrl(input: {
  request: NextRequest;
  state: string;
  challenge: string;
}) {
  const url = new URL(GOOGLE_AUTH);
  url.searchParams.set("client_id", googleClientId());
  url.searchParams.set("redirect_uri", googleRedirectUri(input.request));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GOOGLE_SCOPES);
  url.searchParams.set("state", input.state);
  url.searchParams.set("code_challenge", input.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("access_type", "online");
  url.searchParams.set("prompt", "select_account");
  return url;
}

async function googleJwks() {
  if (jwksCache && jwksCache.expiresAt > Date.now()) return jwksCache.keys;
  const response = await fetch(GOOGLE_JWKS, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not verify Google sign-in");
  const json = (await response.json()) as { keys?: GoogleJwk[] };
  const keys = json.keys ?? [];
  jwksCache = { keys, expiresAt: Date.now() + 60 * 60_000 };
  return keys;
}

function decodeJwtPart(part: string) {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<string, unknown>;
}

async function verifyGoogleIdToken(idToken: string) {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Google sign-in returned an invalid token");
  const [headerPart, payloadPart, signaturePart] = parts;
  const header = decodeJwtPart(headerPart) as { kid?: string; alg?: string };
  if (header.alg !== "RS256" || !header.kid) throw new Error("Google sign-in returned an invalid token");
  const jwk = (await googleJwks()).find((key) => key.kid === header.kid);
  if (!jwk) throw new Error("Could not verify Google sign-in");
  const key = createPublicKey({ key: jwk, format: "jwk" });
  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${headerPart}.${payloadPart}`);
  verifier.end();
  const signature = Buffer.from(signaturePart, "base64url");
  if (!verifier.verify(key, signature)) throw new Error("Could not verify Google sign-in");

  const payload = decodeJwtPart(payloadPart) as GoogleIdPayload;
  const issuer = payload.iss || "";
  if (issuer !== "https://accounts.google.com" && issuer !== "accounts.google.com") {
    throw new Error("Could not verify Google sign-in");
  }
  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audience.includes(googleClientId())) throw new Error("Could not verify Google sign-in");
  if (!payload.exp || payload.exp * 1000 < Date.now() - 30_000) throw new Error("Google sign-in expired. Try again.");
  const email = String(payload.email || "").trim().toLowerCase();
  const verified = payload.email_verified === true || payload.email_verified === "true";
  if (!email || !verified) throw new Error("Google did not share a verified email");
  return {
    email,
    firstName: String(payload.given_name || payload.name || "").trim() || null,
    lastName: String(payload.family_name || "").trim() || null,
    subject: String(payload.sub || ""),
  };
}

export async function exchangeGoogleCode(input: {
  request: NextRequest;
  code: string;
  verifier: string;
}) {
  const body = new URLSearchParams({
    client_id: googleClientId(),
    client_secret: googleClientSecret(),
    code: input.code,
    code_verifier: input.verifier,
    grant_type: "authorization_code",
    redirect_uri: googleRedirectUri(input.request),
  });
  const response = await fetch(GOOGLE_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const json = (await response.json()) as { id_token?: string; error?: string; error_description?: string };
  if (!response.ok || !json.id_token) {
    throw new Error(json.error_description || json.error || "Google sign-in failed");
  }
  return verifyGoogleIdToken(json.id_token);
}
