export const STORE_TEMPLATE_COOKIE = "yangaa_store_template";

export type StoreTemplateId = "1" | "2";

export function parseStoreTemplate(value?: string | null): StoreTemplateId {
  return value === "2" ? "2" : "1";
}

export function readStoreTemplateCookie() {
  if (typeof document === "undefined") return "1" as StoreTemplateId;
  const match = document.cookie.match(/(?:^|; )yangaa_store_template=([^;]+)/);
  return parseStoreTemplate(match?.[1]);
}

export function writeStoreTemplateCookie(template: StoreTemplateId) {
  document.cookie = `${STORE_TEMPLATE_COOKIE}=${template}; path=/; max-age=${60 * 60 * 24 * 90}; samesite=lax`;
}
