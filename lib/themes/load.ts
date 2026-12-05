import { supabaseAdmin } from "@/lib/supabase/admin";
import { isMissingRelation } from "@/lib/shop/shop";
import {
  getThemePreset,
  mergeThemeSettings,
  presetFromName,
  type ShopTheme,
  type ThemePreset,
  type ThemePresetId,
  type ThemeSettings,
} from "./presets";

export type { ShopTheme };

const SETTINGS_KEY = "config/settings_data.json";
const PRESET_KEY = "config/preset";
const FULL_SELECT = "id, name, role, preset, settings, created_at";
const BASIC_SELECT = "id, name, role, previewable, created_at";

type ThemeRow = {
  id: string;
  name: string;
  role: string;
  preset?: string | null;
  settings?: ThemeSettings | null;
  created_at?: string;
};

function missingThemeColumn(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";
  return (
    isMissingRelation(error) ||
    message.includes("schema cache") ||
    ((message.includes("preset") || message.includes("settings")) && (message.includes("column") || message.includes("could not find")))
  );
}

async function readAssets(themeId: string) {
  const db = supabaseAdmin();
  const { data } = await db.from("theme_assets").select("key, content").eq("theme_id", themeId).in("key", [SETTINGS_KEY, PRESET_KEY]);
  const map = new Map((data ?? []).map((row) => [row.key, row.content as string | null]));
  let settings: ThemeSettings | null = null;
  const raw = map.get(SETTINGS_KEY);
  if (raw) {
    try {
      settings = JSON.parse(raw) as ThemeSettings;
    } catch {
      settings = null;
    }
  }
  return { preset: map.get(PRESET_KEY) || "", settings };
}

async function writeAssets(themeId: string, preset: ThemePresetId, settings: ThemeSettings) {
  const db = supabaseAdmin();
  await db.from("theme_assets").upsert(
    [
      { theme_id: themeId, key: SETTINGS_KEY, content: JSON.stringify(settings), content_type: "application/json" },
      { theme_id: themeId, key: PRESET_KEY, content: preset, content_type: "text/plain" },
    ],
    { onConflict: "theme_id,key" },
  );
}

export async function hydrateTheme(row: ThemeRow, brandColor?: string | null, preview = false): Promise<ShopTheme> {
  let presetId = isFinitePreset(row.preset) ? row.preset : presetFromName(row.name);
  let saved = row.settings;
  if (!row.preset || !saved || (typeof saved === "object" && saved && !("sections" in saved) && !("colors" in saved))) {
    const assets = await readAssets(row.id);
    if (isFinitePreset(assets.preset)) presetId = assets.preset;
    if (assets.settings) saved = assets.settings;
  }
  const preset = getThemePreset(presetId);
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    preset: preset.id,
    settings: mergeThemeSettings(preset, saved, brandColor),
    created_at: row.created_at,
    preview,
  };
}

function isFinitePreset(value?: string | null): value is ThemePresetId {
  return value === "studio" || value === "atelier" || value === "market" || value === "lumen" || value === "kiosk";
}

export async function listShopThemes(shopId: string, brandColor?: string | null) {
  const db = supabaseAdmin();
  const full = await db.from("themes").select(FULL_SELECT).eq("shop_id", shopId).order("created_at");
  let rows: ThemeRow[] | null = (full.data ?? null) as ThemeRow[] | null;
  let error = full.error;
  if (error && missingThemeColumn(error)) {
    const fallback = await db.from("themes").select(BASIC_SELECT).eq("shop_id", shopId).order("created_at");
    rows = (fallback.data ?? null) as ThemeRow[] | null;
    error = fallback.error;
  }
  if (error) throw new Error(error.message);
  return Promise.all((rows ?? []).map((row) => hydrateTheme(row, brandColor)));
}

export async function getShopTheme(shopId: string, previewId?: string | null, brandColor?: string | null): Promise<ShopTheme | null> {
  const db = supabaseAdmin();
  if (previewId) {
    const preview = await loadThemeById(shopId, previewId, brandColor, true);
    if (preview) return preview;
  }
  const full = await db.from("themes").select(FULL_SELECT).eq("shop_id", shopId).eq("role", "main").maybeSingle();
  if (full.error && missingThemeColumn(full.error)) {
    const basic = await db.from("themes").select(BASIC_SELECT).eq("shop_id", shopId).eq("role", "main").maybeSingle();
    if (basic.data) return hydrateTheme(basic.data as ThemeRow, brandColor);
    return null;
  }
  if (full.data) return hydrateTheme(full.data as ThemeRow, brandColor);
  const any = await db.from("themes").select(BASIC_SELECT).eq("shop_id", shopId).limit(1).maybeSingle();
  if (any.data) return hydrateTheme(any.data as ThemeRow, brandColor);
  return null;
}

export async function loadThemeById(shopId: string, id: string, brandColor?: string | null, preview = false) {
  const db = supabaseAdmin();
  const full = await db.from("themes").select(FULL_SELECT).eq("shop_id", shopId).eq("id", id).maybeSingle();
  if (full.data) return hydrateTheme(full.data as ThemeRow, brandColor, preview);
  if (full.error && missingThemeColumn(full.error)) {
    const basic = await db.from("themes").select(BASIC_SELECT).eq("shop_id", shopId).eq("id", id).maybeSingle();
    if (basic.data) return hydrateTheme(basic.data as ThemeRow, brandColor, preview);
  }
  return null;
}

export async function saveThemeSettings(shopId: string, id: string, settings: ThemeSettings, name?: string) {
  const db = supabaseAdmin();
  const current = await loadThemeById(shopId, id);
  if (!current) throw new Error("Theme not found");
  const preset = getThemePreset(current.preset);
  const merged = mergeThemeSettings(preset, settings);
  const patch: Record<string, unknown> = { settings: merged };
  if (name?.trim()) patch.name = name.trim();
  const { error } = await db.from("themes").update(patch).eq("id", id).eq("shop_id", shopId);
  if (error && missingThemeColumn(error)) {
    await writeAssets(id, preset.id, merged);
    if (name?.trim()) await db.from("themes").update({ name: name.trim() }).eq("id", id).eq("shop_id", shopId);
  } else if (error) {
    throw new Error(error.message);
  }
  return loadThemeById(shopId, id);
}

export async function insertPresetTheme(shopId: string, preset: ThemePreset, role: "main" | "unpublished") {
  const db = supabaseAdmin();
  const row = {
    shop_id: shopId,
    name: preset.name,
    role,
    preset: preset.id,
    settings: preset.defaults,
  };
  const inserted = await db.from("themes").insert(row).select(FULL_SELECT).single();
  if (inserted.data) return hydrateTheme(inserted.data as ThemeRow);
  if (inserted.error && missingThemeColumn(inserted.error)) {
    const basic = await db.from("themes").insert({ shop_id: shopId, name: preset.name, role }).select(BASIC_SELECT).single();
    if (basic.error) throw new Error(basic.error.message);
    await writeAssets(basic.data.id, preset.id, preset.defaults);
    return hydrateTheme(basic.data as ThemeRow);
  }
  throw new Error(inserted.error?.message || "Could not add theme");
}

export async function publishTheme(shopId: string, id: string) {
  const db = supabaseAdmin();
  const current = await loadThemeById(shopId, id);
  if (!current) throw new Error("Theme not found");
  await db.from("themes").update({ role: "unpublished" }).eq("shop_id", shopId).eq("role", "main");
  const { error } = await db.from("themes").update({ role: "main" }).eq("id", id).eq("shop_id", shopId);
  if (error) throw new Error(error.message);
  return loadThemeById(shopId, id);
}

