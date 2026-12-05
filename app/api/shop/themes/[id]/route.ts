import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { loadThemeById, saveThemeSettings } from "@/lib/themes/load";
import type { ThemeSettings } from "@/lib/themes/presets";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const { id } = await context.params;
    const theme = await loadThemeById(shop.id, id, shop.brand_color);
    if (!theme) return Response.json({ error: "Theme not found" }, { status: 404 });
    return Response.json({
      theme,
      shop: { id: shop.id, name: shop.name, myshopify_domain: shop.myshopify_domain, primary_domain: shop.primary_domain },
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const { id } = await context.params;
    const body = (await request.json()) as { settings?: ThemeSettings; name?: string };
    if (!body.settings && !body.name) return Response.json({ error: "Nothing to save" }, { status: 400 });
    const current = await loadThemeById(shop.id, id, shop.brand_color);
    if (!current) return Response.json({ error: "Theme not found" }, { status: 404 });
    const theme = await saveThemeSettings(shop.id, id, body.settings ?? current.settings, body.name);
    return Response.json({ theme, ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
