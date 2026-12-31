import { describe, expect, it } from "vitest";
import { bachsFeeKobo, pricedForCustomer } from "./price-fees";

describe("customer price", () => {
  it("adds the 4% Yangaa fee and a 2% card fee on top of the store price", () => {
    const quote = pricedForCustomer(1_000_000);
    expect(quote.merchant).toBe(1_000_000);
    expect(quote.yangaa).toBe(40_000);
    expect(quote.customer).toBeGreaterThan(quote.merchant + quote.yangaa);
    expect(quote.bachs).toBe(quote.customer - quote.merchant - quote.yangaa);
    expect(bachsFeeKobo(quote.customer)).toBeLessThanOrEqual(quote.bachs + 1);
  });

  it("caps the payment fee at ₦2,000", () => {
    const quote = pricedForCustomer(20_000_000);
    expect(quote.bachs).toBe(200_000);
    expect(quote.customer).toBe(quote.merchant + quote.yangaa + 200_000);
  });
});
