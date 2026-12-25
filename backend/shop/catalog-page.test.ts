import { describe, expect, it } from "vitest";
import { catalogPageRange, catalogSearch, gridSort, pageFromRows } from "./catalog-page";

describe("catalog pages", () => {
  it("keeps a known sort and falls back to newest", () => {
    expect(gridSort("price-asc")).toBe("price-asc");
    expect(gridSort("nope")).toBe("newest");
  });

  it("cleans a search phrase", () => {
    expect(catalogSearch("  red, shoe_% ")).toBe("red shoe");
  });

  it("asks for one row past the page", () => {
    expect(catalogPageRange(0)).toEqual({ from: 0, to: 24 });
    expect(catalogPageRange(24)).toEqual({ from: 24, to: 48 });
    expect(pageFromRows([1, 2, 3], 2)).toEqual({ items: [1, 2], hasMore: true });
    expect(pageFromRows([1, 2], 2)).toEqual({ items: [1, 2], hasMore: false });
  });
});
