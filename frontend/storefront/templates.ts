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
];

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
