import { afterEach, describe, expect, it } from "vitest";
import { isCustomPrimary, isValidCustomHost, normalizeCustomHost } from "./domain-host";

describe("custom domain hosts", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_APP_DOMAIN;
  });

  it("normalizes URLs and strips www", () => {
    expect(normalizeCustomHost("https://WWW.Shop.Example.com/path")).toBe("shop.example.com");
    expect(normalizeCustomHost("shop.example.com:443")).toBe("shop.example.com");
  });

  it("rejects platform subdomains and localhost", () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = "yangaa.store";
    expect(isValidCustomHost("cool.yangaa.store")).toBe(false);
    expect(isValidCustomHost("yangaa.store")).toBe(false);
    expect(isValidCustomHost("shop.localhost")).toBe(false);
    expect(isValidCustomHost("lex.lvh.me")).toBe(false);
  });

  it("accepts real custom hosts", () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = "yangaa.store";
    expect(isValidCustomHost("shop.brand.com")).toBe(true);
    expect(isValidCustomHost("brand.com")).toBe(true);
  });

  it("detects when primary is a custom domain", () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = "yangaa.store";
    expect(
      isCustomPrimary({ shop_domain: "lex.yangaa.store", primary_domain: "shop.brand.com" }),
    ).toBe(true);
    expect(
      isCustomPrimary({ shop_domain: "lex.yangaa.store", primary_domain: "lex.yangaa.store" }),
    ).toBe(false);
  });
});
