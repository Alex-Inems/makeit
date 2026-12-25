import { describe, expect, it } from "vitest";
import { buildTopPages, buildVisitTrend, buildVisitorRollup } from "./analytics-agg";

const rows = [
  { guest_token: "g1", customer_id: null, path: "/", created_at: "2026-12-14T10:00:00.000Z" },
  { guest_token: "g1", customer_id: null, path: "/products/hat", created_at: "2026-12-14T11:00:00.000Z" },
  { guest_token: "g2", customer_id: null, path: "/", created_at: "2026-12-13T10:00:00.000Z" },
  {
    guest_token: "g3",
    customer_id: "c1",
    path: "/cart",
    created_at: "2026-12-14T12:00:00.000Z",
  },
];

describe("analytics aggregation", () => {
  it("ranks top pages with share", () => {
    const pages = buildTopPages(rows, 3);
    expect(pages[0]).toMatchObject({ path: "/", count: 2, share: 50 });
    expect(pages.map((p) => p.path)).toContain("/products/hat");
  });

  it("builds a fixed-length daily trend", () => {
    const trend = buildVisitTrend(rows, 3);
    expect(trend).toHaveLength(3);
    expect(trend.every((d) => typeof d.count === "number")).toBe(true);
  });

  it("splits signed-in shoppers from anonymous guests", () => {
    const rollup = buildVisitorRollup(
      rows,
      [{ id: "c1", email: "a@b.com", first_name: "Ada", last_name: null, phone: null }],
      (token) => `fp-${token}`,
    );
    expect(rollup.uniqueCustomers).toBe(1);
    expect(rollup.uniqueGuests).toBe(2);
    expect(rollup.shoppers[0].label).toBe("Ada");
    expect(rollup.guests[0].kind).toBe("guest");
  });
});
