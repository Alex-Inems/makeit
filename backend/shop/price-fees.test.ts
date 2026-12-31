import { describe, expect, it } from "vitest";
import { bachsFeeKobo, pricedForCustomer } from "./price-fees";

describe("customer price", () => {
  it("adds only the 4% Yangaa fee on top of the store price", () => {
    const quote = pricedForCustomer(1_000_000);
    expect(quote.merchant).toBe(1_000_000);
    expect(quote.yangaa).toBe(40_000);
    expect(quote.bachs).toBe(0);
    expect(quote.customer).toBe(1_040_000);
  });

  it("caps a separate card fee estimate at ₦2,000", () => {
    expect(bachsFeeKobo(20_000_000)).toBe(200_000);
    expect(bachsFeeKobo(1_000_000)).toBe(20_000);
  });
});
