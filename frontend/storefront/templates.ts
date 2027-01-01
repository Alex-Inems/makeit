export const DEFAULT_STORE_LOOK = "otutuoma";

export const STORE_LOOKS = [
  { id: "otutuoma", name: "Otutuoma", physical: true, layout: "2" as const },
  { id: "tuntun", name: "Tuntun", physical: true, layout: "1" as const },
  { id: "campus", name: "Campus", physical: false, layout: "1" as const },
  { id: "orisis", name: "Orisis", physical: false, layout: "1" as const },
];

export const EDITORIAL_LOOKS = new Set(["campus", "orisis"]);

export function isEditorialLook(look?: string | null) {
  return Boolean(look && EDITORIAL_LOOKS.has(look));
}

export function parseStoreLook(value?: string | null) {
  if (!value) return null;
  if (value === "creator") return "tuntun";
  return STORE_LOOKS.some((item) => item.id === value) ? value : null;
}

export function layoutForLook(look?: string | null, fallback?: string | null): "1" | "2" {
  const found = STORE_LOOKS.find((item) => item.id === look);
  if (found) return found.layout;
  return fallback === "1" ? "1" : "2";
}

export function applyPreviewLook<T extends { store_look?: string; store_template?: string }>(brand: T, look?: string | null): T {
  const parsed = parseStoreLook(look);
  if (!parsed) return brand;
  return { ...brand, store_look: parsed, store_template: layoutForLook(parsed) };
}

export function lookName(look?: string | null) {
  return STORE_LOOKS.find((item) => item.id === look)?.name || "Template";
}

const LOOK_VARS: Record<string, Record<string, string>> = {
  otutuoma: {
    "--bg": "#f6f5f3",
    "--surface": "#ffffff",
    "--primary": "#1c1917",
    "--link": "#1c1917",
    "--on-primary": "#ffffff",
  },
  campus: {
    "--bg": "#f7f3ea",
    "--surface": "#fffdf8",
    "--border": "#e4dccb",
    "--text": "#1b2a4a",
    "--text-secondary": "#3d4d6b",
    "--text-muted": "#6d7a90",
    "--primary": "#1b2a4a",
    "--link": "#1b2a4a",
    "--cta-bg": "#1b2a4a",
    "--cta-fg": "#f7f3ea",
  },
  orisis: {
    "--bg": "#000000",
    "--surface": "#111111",
    "--border": "#222222",
    "--text": "#efefef",
    "--text-secondary": "#e8e8e8",
    "--text-muted": "#b5b5b5",
    "--primary": "#ffffff",
    "--link": "#ffffff",
    "--cta-bg": "#ffffff",
    "--cta-fg": "#000000",
  },
};

export function lookThemeVars(look?: string | null) {
  const parsed = parseStoreLook(look);
  return parsed ? LOOK_VARS[parsed] || {} : {};
}

export const LIGHT_SURFACE: Record<string, string> = {
  "--bg": "#ffffff",
  "--surface": "#ffffff",
  "--border": "#e7e5e4",
  "--text": "#161616",
  "--text-secondary": "#3f3f46",
  "--text-muted": "#71717a",
  "--cta-bg": "#161616",
  "--cta-fg": "#ffffff",
};

export const DARK_SURFACE: Record<string, string> = {
  "--bg": "#111111",
  "--surface": "#1a1a1a",
  "--border": "#2a2a2a",
  "--text": "#f5f5f5",
  "--text-secondary": "#e5e5e5",
  "--text-muted": "#a3a3a3",
  "--cta-bg": "#f5f5f5",
  "--cta-fg": "#111111",
};
