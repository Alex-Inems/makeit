import { describe, expect, it } from "vitest";
import { isStoreTabActive } from "./nav";

describe("store tabs", () => {
  it("marks home only on the store front", () => {
    expect(isStoreTabActive("/", "/")).toBe(true);
    expect(isStoreTabActive("/", "/saved")).toBe(false);
  });

  it("marks account on sign-in and order pages", () => {
    expect(isStoreTabActive("/account", "/account")).toBe(true);
    expect(isStoreTabActive("/account", "/account/login")).toBe(true);
    expect(isStoreTabActive("/account", "/account/orders/1")).toBe(true);
    expect(isStoreTabActive("/cart", "/account")).toBe(false);
  });
});
