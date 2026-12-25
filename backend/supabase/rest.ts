import "server-only";

import { supabaseServiceKey, supabaseUrl } from "@/lib/env";

export function restBase() {
  return supabaseUrl().replace(/\/$/, "");
}

export function restHeaders(extra?: Record<string, string>) {
  const key = supabaseServiceKey();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
    ...extra,
  };
}

export async function restPost(table: string, body: Record<string, unknown>) {
  const res = await fetch(`${restBase()}/rest/v1/${table}`, {
    method: "POST",
    headers: restHeaders(),
    body: JSON.stringify(body),
    keepalive: true,
  });
  if (res.ok) return { ok: true as const, status: res.status, body: "" };
  const text = await res.text();
  return { ok: false as const, status: res.status, body: text };
}

export async function warmRest() {
  try {
    await fetch(`${restBase()}/rest/v1/accounts?select=id&limit=1`, {
      headers: restHeaders(),
      keepalive: true,
    });
  } catch {
    /* ignore */
  }
}

void warmRest();
if (typeof setInterval === "function") {
  setInterval(() => {
    void warmRest();
  }, 20_000).unref?.();
}
