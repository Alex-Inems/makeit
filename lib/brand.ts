export const BRAND_NAME = "MAKEIT";
export const BRAND_COLOR = "#b08956";
export const BRAND_DOMAIN = "makeit.com";

export function displayDomain(value: string | null | undefined) {
  if (!value) return "";
  return value.replace(/myshopify\.test/gi, BRAND_DOMAIN).replace(/makeit\.test/gi, BRAND_DOMAIN);
}

export function storeHostname(handle: string, extra?: string) {
  const suffix = extra ? `-${extra}` : "";
  return `${handle}${suffix}.${BRAND_DOMAIN}`;
}
