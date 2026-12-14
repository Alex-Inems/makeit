export type VisitRow = {
  guest_token: string | null;
  customer_id: string | null;
  path: string | null;
  created_at: string;
};

export type PageHit = { path: string; count: number; share: number };
export type DayHit = { day: string; label: string; count: number };
export type VisitorHit = {
  key: string;
  label: string;
  email: string | null;
  phone: string | null;
  customerId: string | null;
  kind: "customer" | "guest";
  visits: number;
  lastVisit: string;
  lastPath: string;
};

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

function dayLabel(day: string) {
  try {
    return new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  } catch {
    return day;
  }
}

export function buildVisitTrend(rows: VisitRow[], days = 14): DayHit[] {
  const counts = new Map<string, number>();
  const today = new Date();
  today.setUTCHours(12, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    counts.set(d.toISOString().slice(0, 10), 0);
  }
  for (const row of rows) {
    const key = dayKey(row.created_at);
    if (counts.has(key)) counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].map(([day, count]) => ({ day, label: dayLabel(day), count }));
}

export function buildTopPages(rows: VisitRow[], limit = 8): PageHit[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const path = row.path || "/";
    counts.set(path, (counts.get(path) || 0) + 1);
  }
  const total = rows.length || 1;
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([path, count]) => ({ path, count, share: Math.round((count / total) * 100) }));
}

export function buildVisitorRollup(
  rows: VisitRow[],
  customers: Array<{
    id: string;
    email: string | null;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
  }>,
  fingerprintGuest: (token: string) => string,
) {
  const customerMap = new Map(customers.map((row) => [row.id, row]));
  const visitorStats = new Map<string, VisitorHit>();

  for (const row of rows) {
    const key = row.customer_id ? `c:${row.customer_id}` : `g:${row.guest_token || ""}`;
    if (key === "g:") continue;
    const customer = row.customer_id ? customerMap.get(row.customer_id) : null;
    const current = visitorStats.get(key);
    if (current) {
      current.visits += 1;
      if (row.created_at > current.lastVisit) {
        current.lastVisit = row.created_at;
        current.lastPath = row.path || "/";
      }
    } else if (customer) {
      const name =
        [customer.first_name, customer.last_name].filter(Boolean).join(" ").trim() || customer.email || "Customer";
      visitorStats.set(key, {
        key,
        label: name,
        email: customer.email,
        phone: customer.phone,
        customerId: customer.id,
        kind: "customer",
        visits: 1,
        lastVisit: row.created_at,
        lastPath: row.path || "/",
      });
    } else {
      visitorStats.set(key, {
        key,
        label: `Guest ${fingerprintGuest(row.guest_token || "anon").slice(0, 6)}`,
        email: null,
        phone: null,
        customerId: null,
        kind: "guest",
        visits: 1,
        lastVisit: row.created_at,
        lastPath: row.path || "/",
      });
    }
  }

  const all = Array.from(visitorStats.values()).sort(
    (a, b) => b.visits - a.visits || b.lastVisit.localeCompare(a.lastVisit),
  );
  const shoppers = all.filter((row) => row.kind === "customer");
  const guests = all.filter((row) => row.kind === "guest");
  return {
    shoppers,
    guests,
    uniqueCustomers: shoppers.length,
    uniqueGuests: guests.length,
    uniqueVisitors: all.length,
  };
}
