export const COOKIE_CHOICE = "yangaa_cookies";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 180;

export type CookieChoice = "all" | "essential";

export function readCookieChoice(): CookieChoice | "" {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|; )yangaa_cookies=(all|essential)(?:;|$)/);
  return match?.[1] === "all" || match?.[1] === "essential" ? match[1] : "";
}

export function writeCookieChoice(value: CookieChoice) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${COOKIE_CHOICE}=${value}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax${secure}`;
  window.dispatchEvent(new Event("yangaa:cookies"));
}
