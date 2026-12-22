import { describe, expect, it } from "vitest";
import { amountsMatch } from "./bachs-money";
import {
  isClosedPaymentStatus,
  reuseIdempotencyKey,
  shouldSkipLatePaidOverwrite,
  webhookAlreadyProcessed,
} from "./bachs-events";

describe("bachs webhook guards", () => {
  it("treats a processed event as a duplicate", () => {
    expect(webhookAlreadyProcessed("processed")).toBe(true);
    expect(webhookAlreadyProcessed("received")).toBe(false);
    expect(webhookAlreadyProcessed("failed")).toBe(false);
  });

  it("keeps a refunded or voided order closed when a late paid event arrives", () => {
    expect(shouldSkipLatePaidOverwrite("refunded")).toBe(true);
    expect(isClosedPaymentStatus("voided")).toBe(true);
    expect(shouldSkipLatePaidOverwrite("paid")).toBe(false);
    expect(shouldSkipLatePaidOverwrite("pending")).toBe(false);
  });

  it("rejects fulfilment when amount or currency does not match the order", () => {
    expect(amountsMatch(30000, "300.00", "NGN")).toBe(true);
    expect(amountsMatch(30000, "299.00", "NGN")).toBe(false);
    expect(amountsMatch(30000, "300.00", "USD")).toBe(false);
  });

  it("reuses a stored idempotency key for the same operation", () => {
    expect(reuseIdempotencyKey("checkout-order-9-order-9", "checkout-order-9-retry")).toBe(
      "checkout-order-9-order-9",
    );
    expect(reuseIdempotencyKey("", "checkout-order-9-order-9")).toBe("checkout-order-9-order-9");
    expect(reuseIdempotencyKey(null, "seller-account-shop-1")).toBe("seller-account-shop-1");
  });
});
