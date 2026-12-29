export function safeEnterNext(value?: string | null) {
  const next = String(value || "").trim();
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("://")) return "/dashboard";
  if (
    next.startsWith("/dashboard/enter") ||
    next.startsWith("/dashboard/login") ||
    next.startsWith("/dashboard/signup")
  ) {
    return "/dashboard";
  }
  return next;
}

export function authEnterPath(next?: string | null) {
  return `/dashboard/enter?next=${encodeURIComponent(safeEnterNext(next))}`;
}

export function isMobileUserAgent(ua?: string | null) {
  return /android|iphone|ipad|ipod|mobile/i.test(String(ua || ""));
}

export function isMobileEnterClient() {
  if (typeof window === "undefined") return false;
  if (isMobileUserAgent(window.navigator.userAgent)) return true;
  const standalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
  return Boolean(standalone || window.matchMedia("(max-width: 768px)").matches);
}

export function postAuthPath(next?: string | null, mobile = false) {
  const dest = safeEnterNext(next);
  return mobile ? authEnterPath(dest) : dest;
}
