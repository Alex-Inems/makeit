import { describe, expect, it } from "vitest";
import { discountPercent, formatMoney, formatNairaInput, koboToNaira, nairaToKobo, parseNaira } from "./money";

describe("money", () => {
  it("stores naira as integer kobo", () => {
    expect(nairaToKobo(15_000)).toBe(1_500_000);
    expect(koboToNaira(1_500_000)).toBe(15_000);
    expect(nairaToKobo(19.99)).toBe(1999);
  });

  it("formats NGN with the naira sign", () => {
    expect(formatMoney(1_500_000)).toBe("₦15,000");
    expect(formatMoney(150_055)).toBe("₦1,500.55");
  });

  it("reads prices typed with thousands commas", () => {
    expect(parseNaira("30,000")).toBe(30_000);
    expect(parseNaira("30,000.50")).toBe(30_000.5);
    expect(parseNaira("₦15,000")).toBe(15_000);
    expect(parseNaira("")).toBe(0);
    expect(Number.isNaN(parseNaira("abc"))).toBe(true);
    expect(formatNairaInput("30000")).toBe("30,000");
  });

  it("returns zero discount unless compare-at is higher", () => {
    expect(discountPercent(1000, 1000)).toBe(0);
    expect(discountPercent(1000, null)).toBe(0);
    expect(discountPercent(870, 1000)).toBe(13);
  });
});
