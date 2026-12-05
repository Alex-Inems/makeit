import { suggestedPreset, THEME_PRESETS } from "./presets";
import { insertPresetTheme, listShopThemes } from "./load";

export async function ensureShopThemes(shopId: string) {
  const existing = await listShopThemes(shopId);
  const have = new Set(existing.map((theme) => theme.preset));
  const created = [];
  for (const preset of THEME_PRESETS) {
    if (have.has(preset.id)) continue;
    const role = existing.some((theme) => theme.role === "main") || preset.id !== "studio" ? "unpublished" : "main";
    created.push(await insertPresetTheme(shopId, preset, role));
  }
  return [...existing, ...created];
}

export async function provisionShopThemes(shopId: string, industry?: string | null) {
  const main = suggestedPreset(industry);
  const themes = [];
  for (const preset of THEME_PRESETS) {
    const role = preset.id === main ? "main" : "unpublished";
    themes.push(await insertPresetTheme(shopId, preset, role));
  }
  return themes;
}
