/** Bottom navigation. Home is active only on the store front. The other tabs stay active on child routes, such as sign-in. */
const STORE_TABS = ["/", "/saved", "/cart", "/account"] as const;

export type StoreTab = (typeof STORE_TABS)[number];

export function isStoreTabActive(tab: StoreTab, pathname: string) {
  if (tab === "/") return pathname === "/";
  return pathname === tab || pathname.startsWith(`${tab}/`);
}
