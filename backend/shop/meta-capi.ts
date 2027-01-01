import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

const GRAPH = "https://graph.facebook.com/v23.0";

type MetaConfig = { enabled?: boolean; pixel_id?: string; capi_token?: string; test_event_code?: string };

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function metaEmailHash(email: string) {
  const normalized = email.trim().toLowerCase();
  return normalized ? sha256(normalized) : "";
}

export function metaPhoneHash(phone: string) {
  let digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) digits = `234${digits}`;
  return digits ? sha256(digits) : "";
}

function metaFrom(brand: unknown): MetaConfig | null {
  if (!brand || typeof brand !== "object") return null;
  const integrations = (brand as { integrations?: { meta?: MetaConfig } }).integrations;
  const meta = integrations?.meta;
  if (!meta?.enabled) return null;
  const pixel = String(meta.pixel_id || "").trim();
  if (!/^\d{5,20}$/.test(pixel)) return null;
  return { ...meta, pixel_id: pixel };
}

export function metaPurchasePayload(input: {
  orderId: string;
  email?: string | null;
  phone?: string | null;
  totalKobo?: number | null;
  currency?: string | null;
  sourceUrl?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  testEventCode?: string | null;
}) {
  const email = metaEmailHash(String(input.email || ""));
  const phone = metaPhoneHash(String(input.phone || ""));
  const currency = String(input.currency || "NGN").toLowerCase() === "ngn" ? "NGN" : String(input.currency || "NGN");
  const userData: Record<string, unknown> = {};
  if (email) userData.em = [email];
  if (phone) userData.ph = [phone];
  if (input.ip) userData.client_ip_address = input.ip;
  if (input.userAgent) userData.client_user_agent = input.userAgent;
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;
  if (currency === "NGN") userData.country = [sha256("ng")];
  const body: Record<string, unknown> = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        event_id: input.orderId,
        action_source: "website",
        event_source_url: input.sourceUrl || "https://yangaa.store",
        user_data: userData,
        custom_data: {
          currency,
          value: Math.max(0, Number(input.totalKobo || 0)) / 100,
          order_id: input.orderId,
        },
      },
    ],
  };
  const test = String(input.testEventCode || "").trim();
  if (test) body.test_event_code = test;
  return body;
}

export async function sendMetaEvents(pixelId: string, token: string, body: unknown) {
  const res = await fetch(`${GRAPH}/${pixelId}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...(body as object), access_token: token }),
    signal: AbortSignal.timeout(8000),
  });
  const json = (await res.json().catch(() => ({}))) as { events_received?: number; error?: { message?: string; code?: number } };
  return { ok: res.ok && Number(json.events_received || 0) > 0, status: res.status, events: Number(json.events_received || 0), message: json.error?.message || "" };
}

export async function trackMetaPurchase(input: {
  shopId: string;
  orderId: string;
  email?: string | null;
  phone?: string | null;
  totalKobo?: number | null;
  currency?: string | null;
  sourceUrl?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
}) {
  const { data } = await supabaseAdmin().from("shop_settings").select("brand").eq("shop_id", input.shopId).maybeSingle();
  const meta = metaFrom(data?.brand);
  const token = String(meta?.capi_token || "").trim();
  if (!meta?.pixel_id || !token) return { ok: false, message: "Add the conversions token to send purchases to Meta." };
  return sendMetaEvents(
    meta.pixel_id,
    token,
    metaPurchasePayload({ ...input, testEventCode: meta.test_event_code }),
  );
}
