import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    return Response.json({ shop, settings });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = await request.json();
    const db = supabaseAdmin();
    if (body.shop) {
      const { error } = await db.from("shops").update({ ...body.shop, updated_at: new Date().toISOString() }).eq("id", shop.id);
      if (error) return shopError(error);
    }
    if (body.settings) {
      const { data: existing } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
      const incoming = body.settings as Record<string, unknown>;
      const brand =
        incoming.brand && typeof incoming.brand === "object"
          ? { ...(((existing?.brand as object) || {}) as Record<string, unknown>), ...(incoming.brand as Record<string, unknown>) }
          : incoming.brand;
      const next = {
        ...(existing ?? {}),
        ...incoming,
        ...(brand !== undefined ? { brand } : {}),
        shop_id: shop.id,
        updated_at: new Date().toISOString(),
      };
      const { error } = await db.from("shop_settings").upsert(next);
      if (error) return shopError(error);
    }
    const fresh = await getShop();
    const { data: settings } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    return Response.json({ shop: fresh, settings });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
