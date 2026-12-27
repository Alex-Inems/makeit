/** Bottom navigation. Home is active only on the store front. The other tabs stay active on child routes, such as sign-in. */
const STORE_TABS = ["/", "/saved", "/cart", "/account"] as const;

export type StoreTab = (typeof STORE_TABS)[number];

export type StoreLook = "home" | "product" | "cart" | "other";

export function storePathname(pathname: string) {
  if (!pathname || pathname === "/store") return "/";
  const nested = pathname.match(/^\/s\/[^/]+(\/.*)?$/);
  if (nested) return nested[1] || "/";
  return pathname;
}

export function storeLook(pathname: string): StoreLook {
  const path = storePathname(pathname);
  if (path === "/") return "home";
  if (path.startsWith("/products/")) return "product";
  if (path === "/cart") return "cart";
  return "other";
}

export function isStoreTabActive(tab: StoreTab, pathname: string) {
  const path = storePathname(pathname);
  if (tab === "/") return path === "/";
  return path === tab || path.startsWith(`${tab}/`);
}
