export type StoreFont = {
  name: string;
  group: "Sans" | "Serif" | "Display" | "Mono";
  single?: boolean;
};

export const STORE_FONTS: StoreFont[] = [
  { name: "Inter", group: "Sans" },
  { name: "Poppins", group: "Sans" },
  { name: "Outfit", group: "Sans" },
  { name: "Manrope", group: "Sans" },
  { name: "DM Sans", group: "Sans" },
  { name: "Instrument Sans", group: "Sans" },
  { name: "Nunito", group: "Sans" },
  { name: "Nunito Sans", group: "Sans" },
  { name: "Rubik", group: "Sans" },
  { name: "Karla", group: "Sans" },
  { name: "Work Sans", group: "Sans" },
  { name: "Source Sans 3", group: "Sans" },
  { name: "IBM Plex Sans", group: "Sans" },
  { name: "Figtree", group: "Sans" },
  { name: "Plus Jakarta Sans", group: "Sans" },
  { name: "Sora", group: "Sans" },
  { name: "Urbanist", group: "Sans" },
  { name: "Mulish", group: "Sans" },
  { name: "Lato", group: "Sans" },
  { name: "Montserrat", group: "Sans" },
  { name: "Raleway", group: "Sans" },
  { name: "Josefin Sans", group: "Sans" },
  { name: "Quicksand", group: "Sans" },
  { name: "Cabin", group: "Sans" },
  { name: "Barlow", group: "Sans" },
  { name: "Archivo", group: "Sans" },
  { name: "Space Grotesk", group: "Sans" },
  { name: "Lexend", group: "Sans" },
  { name: "Red Hat Display", group: "Sans" },
  { name: "Be Vietnam Pro", group: "Sans" },
  { name: "Albert Sans", group: "Sans" },
  { name: "Onest", group: "Sans" },
  { name: "Open Sans", group: "Sans" },
  { name: "Roboto", group: "Sans" },
  { name: "Noto Sans", group: "Sans" },
  { name: "Libre Franklin", group: "Sans" },
  { name: "Fira Sans", group: "Sans" },
  { name: "Heebo", group: "Sans" },
  { name: "Jost", group: "Sans" },
  { name: "Overpass", group: "Sans" },
  { name: "Public Sans", group: "Sans" },
  { name: "Prompt", group: "Sans" },
  { name: "Epilogue", group: "Sans" },
  { name: "Hanken Grotesk", group: "Sans" },
  { name: "Commissioner", group: "Sans" },
  { name: "Fraunces", group: "Serif" },
  { name: "Playfair Display", group: "Serif" },
  { name: "Cormorant Garamond", group: "Serif" },
  { name: "Libre Baskerville", group: "Serif" },
  { name: "Lora", group: "Serif" },
  { name: "Merriweather", group: "Serif" },
  { name: "Newsreader", group: "Serif" },
  { name: "EB Garamond", group: "Serif" },
  { name: "Crimson Pro", group: "Serif" },
  { name: "Spectral", group: "Serif" },
  { name: "Bitter", group: "Serif" },
  { name: "Instrument Serif", group: "Serif", single: true },
  { name: "Literata", group: "Serif" },
  { name: "Domine", group: "Serif" },
  { name: "Cardo", group: "Serif" },
  { name: "Oswald", group: "Display" },
  { name: "Bebas Neue", group: "Display", single: true },
  { name: "Anton", group: "Display", single: true },
  { name: "Abril Fatface", group: "Display", single: true },
  { name: "Pacifico", group: "Display", single: true },
  { name: "Caveat", group: "Display" },
  { name: "Permanent Marker", group: "Display", single: true },
  { name: "Archivo Black", group: "Display", single: true },
  { name: "IBM Plex Mono", group: "Mono" },
  { name: "Space Mono", group: "Mono" },
  { name: "JetBrains Mono", group: "Mono" },
  { name: "Roboto Mono", group: "Mono" },
  { name: "Inconsolata", group: "Mono" },
];

const byName = new Map(STORE_FONTS.map((font) => [font.name.toLowerCase(), font]));

export function storeFont(value?: string | null) {
  const name = String(value || "").trim().toLowerCase();
  return name ? byName.get(name) || null : null;
}

export function fontStack(value?: string | null) {
  const font = storeFont(value);
  if (!font) return "";
  const fallback =
    font.group === "Serif" ? "Georgia, serif" : font.group === "Mono" ? "ui-monospace, monospace" : "sans-serif";
  return `"${font.name}", ${fallback}`;
}

function familyParam(name: string, weights: string) {
  return `family=${encodeURIComponent(name).replace(/%20/g, "+")}${weights ? `:wght@${weights}` : ""}`;
}

export function storeFontStylesheet(value?: string | null) {
  const chosen = storeFont(value);
  const families = [familyParam("Oooh Baby", "")];
  if (chosen) families.push(familyParam(chosen.name, chosen.single ? "400" : "400;700"));
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}
