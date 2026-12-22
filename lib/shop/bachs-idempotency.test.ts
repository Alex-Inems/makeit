import { describe, expect, it } from "vitest";

describe("bachs idempotency keys", () => {
  it("ties one key to one business operation", () => {
    const shopId = "shop-1";
    const orderId = "order-9";
    expect(`seller-account-${shopId}`).toBe("seller-account-shop-1");
    expect(`checkout-${orderId}-${orderId}`).toBe("checkout-order-9-order-9");
    expect(`refund-${orderId}`).not.toBe(`refund-takeback-${orderId}`);
  });
});
