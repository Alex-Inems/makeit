import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

type MetaConfig = { enabled?: boolean; pixel_id?: string; capi_token?: string };

function metaFrom(brand: unknown): MetaConfig | null {
  if (!brand || typeof brand !== "object") return null;
  const integrations = (brand as { integrations?: { meta?: MetaConfig } }).integrations;
  const meta = integrations?.meta;
  if (!meta?.enabled) return null;
  const pixel = String(meta.pixel_id || "").trim();
  if (!/^\d{5,20}$/.test(pixel)) return null;
  return { ...meta, pixel_id: pixel };
}

export function metaPixelId(brand: unknown) {
  return metaFrom(brand)?.pixel_id || "";
}

export async function trackMetaPurchase(input: {
  shopId: string;
  orderId: string;
  email?: string | null;
  totalKobo?: number | null;
  currency?: string | null;
}) {
  const { data } = await supabaseAdmin().from("shop_settings").select("brand").eq("shop_id", input.shopId).maybeSingle();
  const meta = metaFrom(data?.brand);
  const token = String(meta?.capi_token || "").trim();
  if (!meta?.pixel_id || !token) return;
  const email = String(input.email || "").trim().toLowerCase();
  const em = email ? createHash("sha256").update(email).digest("hex") : "";
  const value = Math.max(0, Number(input.totalKobo || 0)) / 100;
  await fetch(`https://graph.facebook.com/v21.0/${meta.pixel_id}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      access_token: token,
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          event_id: input.orderId,
          action_source: "website",
          user_data: em ? { em: [em] } : {},
          custom_data: { currency: input.currency || "NGN", value },
        },
      ],
    }),
  });
}
