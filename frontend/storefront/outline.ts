const PREFIX = "outline:";

export function productOutline(product?: { tags?: string[] | null } | null) {
  const tag = (product?.tags || []).find((item) => item.toLowerCase().startsWith(PREFIX));
  if (!tag) return [];
  const raw = tag.slice(tag.indexOf(":") + 1).trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map((line) => String(line || "").trim()).filter(Boolean);
  } catch {
    /* A plain list is split below. */
  }
  return raw.split("|").map((line) => line.trim()).filter(Boolean);
}

export function descriptionLines(text: string) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 1)
    .slice(0, 8);
}

export function withOutline(tags: string[], lines: string[]) {
  const rest = tags.filter((tag) => !tag.toLowerCase().startsWith(PREFIX));
  const clean = lines.map((line) => line.trim()).filter(Boolean);
  if (!clean.length) return rest;
  return [...rest, `${PREFIX}${JSON.stringify(clean)}`];
}
