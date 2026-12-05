import type { CSSProperties } from "react";

export const THEME_PRESET_IDS = ["studio", "atelier", "market", "lumen", "kiosk"] as const;
export type ThemePresetId = (typeof THEME_PRESET_IDS)[number];

export type ThemeSectionType =
  | "hero"
  | "featured_collection"
  | "rich_text"
  | "image_with_text"
  | "product_grid"
  | "collection_list"
  | "journal"
  | "testimonials"
  | "newsletter";

export type ThemeTestimonial = { quote: string; name: string; city: string };

export type ThemeSection = {
  id: string;
  type: ThemeSectionType;
  enabled: boolean;
  heading?: string;
  body?: string;
  button_label?: string;
  button_link?: string;
  image?: string;
};

export type ThemeSettings = {
  colors: {
    background: string;
    text: string;
    accent: string;
    muted: string;
    surface: string;
  };
  announcement: { enabled: boolean; text: string };
  logo: { url: string };
  footer: { tagline: string };
  testimonials: ThemeTestimonial[];
  sections: ThemeSection[];
};

export type ThemePreset = {
  id: ThemePresetId;
  name: string;
  description: string;
  header: "centered" | "left" | "split" | "utility";
  headingFont: "display" | "sans";
  cardRatio: "3/4" | "1/1" | "4/5";
  gridCols: 2 | 3 | 4;
  hero: "center" | "fullbleed" | "split";
  rounded: boolean;
  dense: boolean;
  defaults: ThemeSettings;
};

function section(type: ThemeSectionType, extra: Partial<ThemeSection> = {}): ThemeSection {
  return { id: type, type, enabled: true, ...extra };
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "studio",
    name: "Studio",
    description: "Centered wordmark, cream surfaces, editorial product cards.",
    header: "centered",
    headingFont: "display",
    cardRatio: "3/4",
    gridCols: 3,
    hero: "center",
    rounded: false,
    dense: false,
    defaults: {
      colors: { background: "#fffdf8", text: "#161412", accent: "#b08956", muted: "#6a6a6a", surface: "#f3f3ee" },
      announcement: { enabled: true, text: "" },
      logo: { url: "" },
      footer: { tagline: "" },
      testimonials: [],
      sections: [
        section("hero", { heading: "", body: "Website", button_label: "Catalog", button_link: "/collections/all" }),
        section("product_grid", { heading: "Products" }),
      ],
    },
  },
  {
    id: "atelier",
    name: "Atelier",
    description: "Fashion editorial. Large type, full-bleed hero, two-column products.",
    header: "split",
    headingFont: "display",
    cardRatio: "3/4",
    gridCols: 2,
    hero: "fullbleed",
    rounded: false,
    dense: false,
    defaults: {
      colors: { background: "#f7f4ef", text: "#111111", accent: "#111111", muted: "#6b6560", surface: "#ece7df" },
      announcement: { enabled: false, text: "New season — lookbook online" },
      logo: { url: "" },
      footer: { tagline: "" },
      testimonials: [],
      sections: [
        section("hero", { heading: "", body: "The new collection", button_label: "Shop the look", button_link: "/collections/all" }),
        section("featured_collection", { heading: "Selected" }),
        section("rich_text", { heading: "Made to be worn", body: "Cut, cloth, and color with a slower pace." }),
        section("product_grid", { heading: "All products" }),
      ],
    },
  },
  {
    id: "market",
    name: "Market",
    description: "Dense catalog for food and everyday retail. Strong prices, left logo.",
    header: "left",
    headingFont: "sans",
    cardRatio: "1/1",
    gridCols: 3,
    hero: "split",
    rounded: false,
    dense: true,
    defaults: {
      colors: { background: "#fff8f0", text: "#1c1917", accent: "#c2410c", muted: "#78716c", surface: "#ffedd5" },
      announcement: { enabled: true, text: "Same-day pickup in store" },
      logo: { url: "" },
      footer: { tagline: "" },
      testimonials: [],
      sections: [
        section("hero", { heading: "", body: "Fresh this week", button_label: "Shop now", button_link: "/collections/all" }),
        section("product_grid", { heading: "On the shelf" }),
        section("image_with_text", { heading: "From our kitchen", body: "Small batches. Clear prices. Ready when you are." }),
      ],
    },
  },
  {
    id: "lumen",
    name: "Lumen",
    description: "Beauty and home. Soft surfaces, rounded cards, a story block first.",
    header: "centered",
    headingFont: "display",
    cardRatio: "4/5",
    gridCols: 3,
    hero: "center",
    rounded: true,
    dense: false,
    defaults: {
      colors: { background: "#fbf7f4", text: "#3f2e2a", accent: "#c9a07a", muted: "#8a746c", surface: "#f3e8e1" },
      announcement: { enabled: true, text: "Complimentary wrapping on every order" },
      logo: { url: "" },
      footer: { tagline: "" },
      testimonials: [],
      sections: [
        section("hero", { heading: "", body: "Rituals for slower days", button_label: "Explore", button_link: "/collections/all" }),
        section("rich_text", { heading: "Care, bottled", body: "Formulas and objects chosen for how they feel in the hand." }),
        section("featured_collection", { heading: "Featured" }),
        section("image_with_text", { heading: "A quieter shelf", body: "Fewer things, better made." }),
      ],
    },
  },
  {
    id: "kiosk",
    name: "Kiosk",
    description: "High-volume retail. Compact cards, four-column grid, utility header.",
    header: "utility",
    headingFont: "sans",
    cardRatio: "1/1",
    gridCols: 4,
    hero: "split",
    rounded: false,
    dense: true,
    defaults: {
      colors: { background: "#f4f4f5", text: "#09090b", accent: "#2563eb", muted: "#52525b", surface: "#e4e4e7" },
      announcement: { enabled: true, text: "Free delivery over ₦50,000" },
      logo: { url: "" },
      footer: { tagline: "" },
      testimonials: [],
      sections: [
        section("product_grid", { heading: "Catalog" }),
        section("hero", { heading: "", body: "Spec sheets and stock, ready to ship.", button_label: "Browse all", button_link: "/collections/all" }),
      ],
    },
  },
];

export function isThemePresetId(value: string | null | undefined): value is ThemePresetId {
  return THEME_PRESET_IDS.includes(value as ThemePresetId);
}

export function getThemePreset(id?: string | null): ThemePreset {
  return THEME_PRESETS.find((preset) => preset.id === id) ?? THEME_PRESETS[0];
}

export function presetFromName(name?: string | null): ThemePresetId {
  const needle = (name || "").trim().toLowerCase();
  const match = THEME_PRESETS.find((preset) => preset.name.toLowerCase() === needle || preset.id === needle);
  return match?.id ?? "studio";
}

export function suggestedPreset(industry?: string | null): ThemePresetId {
  const value = (industry || "").toLowerCase();
  if (value.includes("fashion") || value.includes("apparel")) return "atelier";
  if (value.includes("food") || value.includes("drink")) return "market";
  if (value.includes("beauty") || value.includes("home")) return "lumen";
  if (value.includes("electronic")) return "kiosk";
  return "studio";
}

export function mergeThemeSettings(preset: ThemePreset, saved?: Partial<ThemeSettings> | null, brandColor?: string | null): ThemeSettings {
  const defaults = preset.defaults;
  const colors = { ...defaults.colors, ...(saved?.colors ?? {}) };
  if (brandColor && (!saved?.colors?.accent || saved.colors.accent === defaults.colors.accent)) {
    colors.accent = brandColor;
  }
  const savedSections = saved?.sections;
  const sections =
    Array.isArray(savedSections) && savedSections.length
      ? savedSections.map((section, index) => ({
          ...defaults.sections[index],
          ...section,
          id: section.id || defaults.sections[index]?.id || `section-${index}`,
          type: section.type || defaults.sections[index]?.type || "rich_text",
          enabled: section.enabled !== false,
        }))
      : defaults.sections;
  return {
    colors,
    announcement: { ...defaults.announcement, ...(saved?.announcement ?? {}) },
    logo: { ...defaults.logo, ...(saved?.logo ?? {}) },
    footer: { tagline: saved?.footer?.tagline || defaults.footer?.tagline || "" },
    testimonials: Array.isArray(saved?.testimonials) && saved.testimonials.length ? saved.testimonials : defaults.testimonials || [],
    sections,
  };
}

export function themeCssVars(settings: ThemeSettings) {
  return {
    "--store-bg": settings.colors.background,
    "--store-text": settings.colors.text,
    "--store-accent": settings.colors.accent,
    "--store-muted": settings.colors.muted,
    "--store-surface": settings.colors.surface,
  } as CSSProperties;
}

export type ShopTheme = {
  id: string;
  name: string;
  role: string;
  preset: ThemePresetId;
  settings: ThemeSettings;
  created_at?: string;
  preview?: boolean;
};

export function publicTheme(theme: ShopTheme | null) {
  if (!theme) return null;
  return { id: theme.id, name: theme.name, role: theme.role, preset: theme.preset, settings: theme.settings, preview: Boolean(theme.preview) };
}

export function defaultStudioTheme(): ShopTheme {
  const preset = getThemePreset("studio");
  return {
    id: "studio",
    name: preset.name,
    role: "main",
    preset: "studio",
    settings: preset.defaults,
  };
}
