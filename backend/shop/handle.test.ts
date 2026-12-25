import { describe, expect, it } from "vitest";
import { handleize } from "./handle";

describe("handleize", () => {
  it("slugifies store and product names", () => {
    expect(handleize("Lex shoes")).toBe("lex-shoes");
    expect(handleize("  Bola Market 3003 ")).toBe("bola-market-3003");
  });

  it("falls back when the name has no letters", () => {
    expect(handleize("***")).toBe("item");
    expect(handleize("")).toBe("item");
  });
});
