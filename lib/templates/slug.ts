export function slugify(value: string) {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return base || "template";
}

export function repoSlug(fullName: string, id: number | string) {
  return `${slugify(fullName)}-${id}`;
}
