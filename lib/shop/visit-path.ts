/** Normalize storefront paths before recording analytics visits. */

export function normalizeVisitPath(raw: string | null | undefined) {
  let path = String(raw || "/").trim() || "/";
  try {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      path = new URL(path).pathname || "/";
    }
  } catch {
    path = "/";
  }
  path = path.split("?")[0]?.split("#")[0] || "/";
  if (!path.startsWith("/")) path = `/${path}`;
  // App router serves the shop home as /store after proxy rewrite.
  if (path === "/store" || path === "/store/") path = "/";
  // Drop nested /s/{slug} prefix if a client ever sends it.
  const nested = path.match(/^\/s\/[^/]+(\/.*)?$/);
  if (nested) path = nested[1] || "/";
  if (path.length > 240) path = path.slice(0, 240);
  return path || "/";
}
