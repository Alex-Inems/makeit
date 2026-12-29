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
