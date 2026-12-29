const CACHE_KEY = "yangaa_dash_boot";
const ENTER_KEY = "yangaa_enter_at";
const CACHE_MS = 120000;
const ENTER_MS = 20000;

export type DashBootCache = {
  at: number;
  me?: unknown;
  bootstrap?: Record<string, unknown>;
  products?: { rows?: unknown[] };
  balance?: { balance?: { pending?: number; available?: number; unavailable?: boolean } };
  analytics?: { stats?: unknown };
  notifications?: { inbox?: unknown[]; unread?: number };
};

async function readJson(url: string) {
  const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

export function readDashBoot(): DashBootCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DashBootCache;
    if (!parsed?.at || Date.now() - parsed.at > CACHE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function markEnterReady() {
  window.sessionStorage.setItem(ENTER_KEY, String(Date.now()));
  document.cookie = "yangaa_entered=1; path=/; samesite=lax";
}

export function recentlyEntered() {
  const at = Number(window.sessionStorage.getItem(ENTER_KEY) || 0);
  const cookie = document.cookie.split(";").some((part) => part.trim() === "yangaa_entered=1");
  return Boolean(cookie || (at && Date.now() - at < ENTER_MS));
}

export function clearEnterReady() {
  window.sessionStorage.removeItem(ENTER_KEY);
  document.cookie = "yangaa_entered=; path=/; max-age=0; samesite=lax";
}

export async function preloadDashboard(nextPath: string) {
  const me = await readJson("/api/auth/me");
  if (me.status === 401 || !me.ok) return { signedIn: false as const };

  const [bootstrap, products, balance, analytics, notifications] = await Promise.all([
    readJson("/api/shop/bootstrap"),
    readJson("/api/shop/products"),
    readJson("/api/shop/balance"),
    readJson("/api/shop/analytics"),
    readJson("/api/shop/notifications"),
  ]);

  const cache: DashBootCache = {
    at: Date.now(),
    me: me.json,
    bootstrap: bootstrap.json,
    products: products.json,
    balance: balance.json,
    analytics: analytics.json,
    notifications: notifications.json,
  };
  window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache));

  const dest = nextPath.startsWith("/") ? nextPath : "/dashboard";
  void fetch(dest, { credentials: "same-origin" }).catch(() => undefined);
  return { signedIn: true as const, cache };
}
