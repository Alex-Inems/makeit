import { describe, expect, it } from "vitest";
import { normalizeVisitPath } from "./visit-path";

describe("normalizeVisitPath", () => {
  it("maps store home to /", () => {
    expect(normalizeVisitPath("/store")).toBe("/");
    expect(normalizeVisitPath("/store/")).toBe("/");
  });

  it("strips query, hash, and nested store prefixes", () => {
    expect(normalizeVisitPath("/products/hat?ref=1#x")).toBe("/products/hat");
    expect(normalizeVisitPath("/s/lex/cart")).toBe("/cart");
  });

  it("defaults empty values", () => {
    expect(normalizeVisitPath("")).toBe("/");
    expect(normalizeVisitPath(null)).toBe("/");
  });
});
