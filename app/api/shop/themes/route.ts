import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { ensureShopThemes } from "@/lib/themes/install";
import { insertPresetTheme, listShopThemes, loadThemeById, publishTheme } from "@/lib/themes/load";
import { getThemePreset, isThemePresetId, THEME_PRESETS } from "@/lib/themes/presets";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const themes = await ensureShopThemes(shop.id);
    return Response.json({
      themes,
      presets: THEME_PRESETS.map((preset) => ({
        id: preset.id,
        name: preset.name,
        description: preset.description,
        headingFont: preset.headingFont,
        colors: preset.defaults.colors,
      })),
      currentId: themes.find((theme) => theme.role === "main")?.id ?? themes[0]?.id ?? null,
      shop: { id: shop.id, name: shop.name, myshopify_domain: shop.myshopify_domain, primary_domain: shop.primary_domain },
    });
  } catch (error) {
    const err = error as { message?: string };
    if (isMissingRelation(err) || err.message?.includes("schema cache")) {
      return Response.json({ error: "Commerce tables are missing. Run the MAKEIT SQL migrations in the editor.", themes: [], presets: THEME_PRESETS }, { status: 503 });
    }
    return shopError(err);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as { action?: string; preset?: string; id?: string };
    if (body.action === "publish") {
      if (!body.id) return Response.json({ error: "Missing theme" }, { status: 400 });
      const theme = await publishTheme(shop.id, body.id);
      return Response.json({ theme, ok: true });
    }
    if (body.action === "add") {
      if (!isThemePresetId(body.preset)) return Response.json({ error: "Unknown theme" }, { status: 400 });
      const existing = await listShopThemes(shop.id, shop.brand_color);
      const found = existing.find((theme) => theme.preset === body.preset);
      if (found) return Response.json({ theme: found, ok: true });
      const theme = await insertPresetTheme(shop.id, getThemePreset(body.preset), "unpublished");
      return Response.json({ theme, ok: true }, { status: 201 });
    }
    const id = body.id;
    if (id) {
      const theme = await loadThemeById(shop.id, id, shop.brand_color);
      return Response.json({ theme });
    }
    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
