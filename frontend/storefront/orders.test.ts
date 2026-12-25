import { describe, expect, it } from "vitest";
import { attachOrderLines, formatOrderDate, orderStatusClass, orderStatusLabel, productPlainText } from "./orders";

describe("product descriptions", () => {
  it("strips html and keeps a short plain sentence", () => {
    expect(productPlainText("<p>Soft cotton &amp; a calm fit.</p>")).toBe("Soft cotton & a calm fit.");
    expect(productPlainText("   ")).toBeNull();
    expect(productPlainText(null)).toBeNull();
  });

  it("cuts a long description", () => {
    const text = productPlainText("word ".repeat(80));
    expect(text?.endsWith("…")).toBe(true);
    expect((text ?? "").length).toBeLessThanOrEqual(160);
  });
});

describe("order status", () => {
  it("labels and colors payment states", () => {
    expect(orderStatusLabel("")).toBe("Pending");
    expect(orderStatusLabel("partially_paid")).toBe("Partially paid");
    expect(orderStatusClass("paid")).toBe("is-good");
    expect(orderStatusClass("unpaid")).toBe("is-wait");
    expect(orderStatusClass("partially_paid")).toBe("is-wait");
    expect(orderStatusClass("refunded")).toBe("is-bad");
  });

  it("rejects a bad date", () => {
    expect(formatOrderDate("")).toBe("");
    expect(formatOrderDate("not-a-date")).toBe("");
    expect(formatOrderDate("2026-12-25T12:00:00.000Z")).toMatch(/2026/);
  });
});

describe("order lines", () => {
  it("attaches the first photo and the product description", () => {
    const [order] = attachOrderLines(
      [{ id: "order-1", name: "#1001" }],
      [
        { id: "line-1", order_id: "order-1", product_id: "prod-1", title: "Sandbox Tee", quantity: 2, price: 1500 },
        { id: "line-2", order_id: "missing", product_id: null, title: "Loose item", quantity: 1, price: 500 },
      ],
      [{ id: "prod-1", body_html: "<p>Heavy cotton.</p>" }],
      [
        { product_id: "prod-1", src: "/late.jpg", position: 2 },
        { product_id: "prod-1", src: "/first.jpg", position: 1 },
      ],
    );
    expect(order.lines).toEqual([
      {
        id: "line-1",
        title: "Sandbox Tee",
        quantity: 2,
        price: 1500,
        image: "/first.jpg",
        description: "Heavy cotton.",
      },
    ]);
  });
});
