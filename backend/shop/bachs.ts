import "server-only";
import { webhooks } from "@bachs/sdk";
import { reuseIdempotencyKey } from "@/lib/shop/bachs-events";
import { canonicalPublicOrigin, configuredAppDomain } from "@/lib/shop/url";

export class BachsApiError extends Error {
  statusCode: number;
  errorCode: string;
  outcomeUnknown: boolean;

  constructor(message: string, input: { statusCode: number; errorCode?: string; outcomeUnknown?: boolean }) {
    super(message);
    this.name = "BachsApiError";
    this.statusCode = input.statusCode;
    this.errorCode = input.errorCode || "";
    this.outcomeUnknown = Boolean(input.outcomeUnknown);
  }
}

export function bachsApiKey() {
  return process.env.BACHS_API_KEY?.trim() || "";
}

export function bachsWebhookSecrets() {
  return [process.env.BACHS_WEBHOOK_SECRET, process.env.BACHS_WEBHOOK_SECRET_LOCAL]
    .flatMap((value) => String(value || "").split(","))
    .map((value) => value.trim())
    .filter(Boolean);
}

export function bachsWebhookSecret() {
  return bachsWebhookSecrets()[0] || "";
}

export { marketplaceBachsReady } from "@/lib/shop/bachs-ready";

export function bachsBaseUrl() {
  const key = bachsApiKey();
  if (key.startsWith("sk_live_")) return "https://api.bachs.io";
  return "https://sandbox-api.bachs.io";
}

export function publicAppOrigin() {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return canonicalPublicOrigin(explicit);
  const domain = configuredAppDomain();
  if (domain) return canonicalPublicOrigin(`https://${domain}`);
  return "http://localhost:3000";
}

export function isPublicCheckoutOrigin(origin: string) {
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) return false;
    if (host.endsWith(".lvh.me") || host === "lvh.me" || host.endsWith(".makeit.test")) return false;
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function bachsDashboardUrls(origin?: string) {
  const base = (origin || publicAppOrigin()).replace(/\/$/, "");
  return {
    webhook_url: `${base}/api/bachs/webhook`,
    bank_return_url: `${base}/dashboard/settings/payments/bank/done`,
    bank_refresh_url: `${base}/dashboard/settings/payments/bank/refresh`,
  };
}

type BachsRequest = {
  method: "GET" | "POST" | "PATCH";
  path: string;
  body?: unknown;
  accountId?: string;
  idempotencyKey?: string;
};

export async function bachsRequest<T = Record<string, unknown>>(input: BachsRequest): Promise<T> {
  const key = bachsApiKey();
  if (!key) throw new BachsApiError("Bachs API key is not configured.", { statusCode: 503 });

  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    Accept: "application/json",
  };
  if (input.body !== undefined) headers["Content-Type"] = "application/json";
  if (input.accountId) headers["X-Account-Id"] = input.accountId;
  if (input.idempotencyKey && (input.method === "POST" || input.method === "PATCH")) {
    headers["Idempotency-Key"] = input.idempotencyKey;
  }

  let response: Response;
  try {
    response = await fetch(`${bachsBaseUrl()}${input.path}`, {
      method: input.method,
      headers,
      body: input.body === undefined ? undefined : JSON.stringify(input.body),
    });
  } catch (error) {
    throw new BachsApiError(error instanceof Error ? error.message : "Bachs request failed", {
      statusCode: 0,
      outcomeUnknown: input.method !== "GET",
    });
  }

  const text = await response.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = {};
    }
  }

  if (!response.ok) {
    const detail = String(json.detail || json.message || `Bachs request failed (${response.status})`);
    throw new BachsApiError(detail, {
      statusCode: response.status,
      errorCode: String(json.error_code || ""),
      outcomeUnknown: response.status >= 500,
    });
  }

  return json as T;
}

export function constructBachsEvent(rawBody: string | Uint8Array, headers: Headers, secret?: string) {
  const secrets = secret ? [secret] : bachsWebhookSecrets();
  let lastError: unknown;
  for (const candidate of secrets) {
    try {
      return webhooks.constructEvent(rawBody, headers, candidate);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Invalid Bachs webhook signature");
}

export async function persistIdempotencyKey(operation: string, resourceId: string, fallback: string) {
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const db = supabaseAdmin();
  const { data, error: readError } = await db
    .from("bachs_idempotency_keys")
    .select("idempotency_key")
    .eq("operation", operation)
    .eq("resource_id", resourceId)
    .maybeSingle();
  if (readError && /does not exist|schema cache|bachs_idempotency/i.test(readError.message || "")) return fallback;
  if (data?.idempotency_key) return reuseIdempotencyKey(data.idempotency_key, fallback);
  const { error } = await db.from("bachs_idempotency_keys").insert({
    operation,
    resource_id: resourceId,
    idempotency_key: fallback,
  });
  if (error && /does not exist|schema cache|bachs_idempotency/i.test(error.message || "")) return fallback;
  if (error && /duplicate|unique/i.test(error.message || "")) {
    const { data: again } = await db
      .from("bachs_idempotency_keys")
      .select("idempotency_key")
      .eq("operation", operation)
      .eq("resource_id", resourceId)
      .maybeSingle();
    if (again?.idempotency_key) return reuseIdempotencyKey(again.idempotency_key, fallback);
  }
  return fallback;
}
