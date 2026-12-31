export const STORE_LOOKS = [
  { id: "tuntun", name: "Tuntun", physical: true, layout: "1" as const },
  { id: "kyau", name: "Kyau", physical: true, layout: "1" as const },
  { id: "firi", name: "Firi", physical: true, layout: "1" as const },
  { id: "asana", name: "Asana", physical: false, layout: "2" as const },
  { id: "onye_nkuzi", name: "Onye Nkuzi", physical: false, layout: "2" as const },
  { id: "otutuoma", name: "Otutuoma", physical: false, layout: "2" as const },
  { id: "ogbaragba", name: "Ogbaragba", physical: true, layout: "1" as const },
  { id: "uyai", name: "Uyai", physical: false, layout: "2" as const },
  { id: "eki", name: "Eki", physical: true, layout: "1" as const },
  { id: "asiko", name: "Asiko", physical: false, layout: "2" as const },
  { id: "formrest", name: "Formrest", physical: true, layout: "1" as const },
  { id: "folio", name: "Folio", physical: false, layout: "1" as const },
  { id: "akoko", name: "Akoko", physical: false, layout: "1" as const },
  { id: "campus", name: "Campus", physical: false, layout: "1" as const },
  { id: "ukema", name: "Ukema", physical: false, layout: "1" as const },
  { id: "orisis", name: "Orisis", physical: false, layout: "1" as const },
];

export const EDITORIAL_LOOKS = new Set(["formrest", "folio", "akoko", "campus", "ukema", "orisis"]);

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
  return fallback === "2" ? "2" : "1";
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
  kyau: {
    "--bg": "#121826",
    "--surface": "#1b2433",
    "--border": "#334155",
    "--text": "#f8fafc",
    "--text-secondary": "#cbd5e1",
    "--text-muted": "#94a3b8",
    "--cta-bg": "#1b2433",
    "--cta-fg": "#f8fafc",
  },
  firi: {
    "--bg": "#f7f1e8",
    "--surface": "#fffdf9",
    "--border": "#eadfce",
    "--text": "#2b241c",
    "--text-secondary": "#5c5348",
    "--text-muted": "#8a8175",
  },
  asana: {
    "--bg": "#16121f",
    "--surface": "#221c2e",
    "--border": "#3b3350",
    "--text": "#f6f1ff",
    "--text-secondary": "#d4cbe6",
    "--text-muted": "#a89bbb",
    "--primary": "#8b7cf6",
    "--link": "#c4b5fd",
    "--cta-bg": "#221c2e",
    "--cta-fg": "#f6f1ff",
  },
  onye_nkuzi: {
    "--bg": "#fff8ef",
    "--surface": "#ffffff",
    "--primary": "#c45c26",
    "--link": "#c45c26",
  },
  otutuoma: {
    "--bg": "#fff4ea",
    "--surface": "#ffffff",
    "--primary": "#d9480f",
    "--link": "#d9480f",
  },
  ogbaragba: {
    "--bg": "#ffffff",
    "--surface": "#ffffff",
    "--border": "#e5e7eb",
  },
  uyai: {
    "--bg": "#f4efe8",
    "--surface": "#fbf8f4",
    "--text": "#1d2433",
  },
  eki: {
    "--bg": "#fafafa",
    "--surface": "#ffffff",
  },
  asiko: {
    "--bg": "#111111",
    "--surface": "#1a1a1a",
    "--border": "#2a2a2a",
    "--text": "#f5f5f5",
    "--text-secondary": "#d4d4d4",
    "--text-muted": "#a3a3a3",
    "--cta-bg": "#1a1a1a",
    "--cta-fg": "#f5f5f5",
  },
  formrest: {
    "--bg": "#ffffff",
    "--surface": "#ffffff",
    "--border": "#e6e4dc",
    "--text": "#243e32",
    "--text-secondary": "#4d5c54",
    "--text-muted": "#6d7a72",
    "--primary": "#243e32",
    "--link": "#243e32",
    "--cta-bg": "#243e32",
    "--cta-fg": "#ffffff",
  },
  folio: {
    "--bg": "#0e1116",
    "--surface": "#171b22",
    "--border": "#2a3140",
    "--text": "#f4efe4",
    "--text-secondary": "#c9c2b4",
    "--text-muted": "#9a9386",
    "--primary": "#d6ff4b",
    "--link": "#d6ff4b",
    "--cta-bg": "#d6ff4b",
    "--cta-fg": "#0e1116",
  },
  akoko: {
    "--bg": "#f6efe6",
    "--surface": "#fffaf4",
    "--border": "#e6d8c8",
    "--text": "#2a2118",
    "--text-secondary": "#5c4e40",
    "--text-muted": "#8a7766",
    "--primary": "#c45c26",
    "--link": "#c45c26",
    "--cta-bg": "#c45c26",
    "--cta-fg": "#fffaf4",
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
  ukema: {
    "--bg": "#ffffff",
    "--surface": "#f6f5f3",
    "--border": "#e7e5e4",
    "--text": "#1c1917",
    "--text-secondary": "#44403c",
    "--text-muted": "#78716c",
    "--primary": "#1c1917",
    "--link": "#1d4ed8",
    "--cta-bg": "#1c1917",
    "--cta-fg": "#ffffff",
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
