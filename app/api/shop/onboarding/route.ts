import { requireAdmin, shopError } from "@/lib/shop/guard";
import { parseOnboarding, parseSellMode } from "@/lib/shop/onboarding";
import { getShop } from "@/lib/shop/shop";
import { sanitizeHex } from "@/lib/storefront/theme";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { storefrontPath } from "@/lib/shop/url";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const { data: settings } = await db
      .from("shop_settings")
      .select("onboarding, brand")
      .eq("shop_id", shop.id)
      .maybeSingle();
    const { count } = await db.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shop.id);
    const parsed = parseOnboarding(settings?.onboarding);
    const brand = (settings?.brand && typeof settings.brand === "object" ? settings.brand : {}) as Record<string, unknown>;
    const sellMode = parseSellMode(parsed.sell_mode || brand.sell_mode);
    const onboarding = { ...parsed, sell_mode: sellMode };
    return Response.json({
      shop: {
        name: shop.name,
        brand_color: shop.brand_color,
        website: storefrontPath(shop),
      },
      productCount: count ?? 0,
      onboarding,
      brand: { sell_mode: sellMode },
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as {
      brand_color?: string;
      complete?: boolean;
      color_set?: boolean;
      look_set?: boolean;
      sell_mode?: string;
    };
    const db = supabaseAdmin();
    const { data: existing } = await db.from("shop_settings").select("*").eq("shop_id", shop.id).maybeSingle();
    const current = parseOnboarding(existing?.onboarding);
    const next = {
      started: true,
      color_set: current.color_set || Boolean(body.brand_color) || Boolean(body.color_set),
      look_set: current.look_set || Boolean(body.look_set),
      complete: current.complete || Boolean(body.complete),
      sell_mode: body.sell_mode ? parseSellMode(body.sell_mode) : current.sell_mode,
    };
    if (body.brand_color) {
      const color = sanitizeHex(body.brand_color);
      await db.from("shops").update({ brand_color: color, updated_at: new Date().toISOString() }).eq("id", shop.id);
      next.color_set = true;
    }
    await db.from("shop_settings").upsert({
      ...(existing ?? {}),
      shop_id: shop.id,
      onboarding: next,
      updated_at: new Date().toISOString(),
    });
    return Response.json({ ok: true, onboarding: next });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
