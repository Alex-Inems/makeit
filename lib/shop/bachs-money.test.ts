import { describe, expect, it } from "vitest";
import { amountsMatch, bachsAmountToKobo, koboToBachsAmount, marketplaceSplit } from "./bachs-money";

describe("bachs money", () => {
  it("converts kobo to decimal naira strings", () => {
    expect(koboToBachsAmount(2900)).toBe("29.00");
    expect(koboToBachsAmount(1000000)).toBe("10000.00");
    expect(bachsAmountToKobo("29.00")).toBe(2900);
    expect(bachsAmountToKobo("10000.00")).toBe(1000000);
  });

  it("splits marketplace fee as amounts, not percentages on the wire", () => {
    const split = marketplaceSplit(1_000_000, 5);
    expect(split.ok).toBe(true);
    expect(split.gross).toBe("10000.00");
    expect(split.fee).toBe("500.00");
    expect(split.seller).toBe("9500.00");
    expect(split.feeKobo).toBeGreaterThan(0);
    expect(split.sellerKobo).toBeLessThan(split.grossKobo);
  });

  it("matches order amount and currency before fulfilment", () => {
    expect(amountsMatch(2900, "29.00", "NGN")).toBe(true);
    expect(amountsMatch(2900, "29.00", "USD")).toBe(false);
    expect(amountsMatch(2900, "28.00", "NGN")).toBe(false);
  });
});
