import { afterEach, describe, expect, it } from "vitest";
import { canonicalPublicOrigin, hostnameOf, shopSlugFromHost, slugFromStorePath, storefrontPath } from "./url";

describe("store URLs", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_APP_DOMAIN;
  });

  it("reads hostnames from URLs and forwarded hosts", () => {
    expect(hostnameOf("https://Lex-Shoes.lvh.me:3000")).toBe("lex-shoes.lvh.me");
    expect(hostnameOf("lex-shoes.lvh.me:3000")).toBe("lex-shoes.lvh.me");
  });

  it("takes the store slug from a subdomain, not from /s/ paths in production routing", () => {
    expect(shopSlugFromHost("lex-shoes.lvh.me")).toBe("lex-shoes");
    expect(shopSlugFromHost("localhost")).toBe("");
    expect(shopSlugFromHost("lvh.me")).toBe("");
    expect(slugFromStorePath("/s/lex-shoes/cart")).toBe("lex-shoes");
  });

  it("uses the configured apex for production-style hosts", () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = "makeit.com";
    expect(shopSlugFromHost("lex-shoes.makeit.com")).toBe("lex-shoes");
    expect(shopSlugFromHost("www.makeit.com")).toBe("");
  });

  it("sends Paystack callbacks to www when the apex host is configured", () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = "yangaa.store";
    expect(canonicalPublicOrigin("https://yangaa.store")).toBe("https://www.yangaa.store");
    expect(canonicalPublicOrigin("https://www.yangaa.store")).toBe("https://www.yangaa.store");
    expect(canonicalPublicOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("uses the platform store link even when a custom domain is set", () => {
    process.env.NEXT_PUBLIC_APP_DOMAIN = "yangaa.store";
    expect(
      storefrontPath({
        shop_domain: "lex.yangaa.store",
        primary_domain: "shop.brand.com",
      }),
    ).toContain("lex");
    expect(
      storefrontPath({
        shop_domain: "lex.yangaa.store",
        primary_domain: "shop.brand.com",
      }),
    ).not.toContain("shop.brand.com");
    expect(
      storefrontPath({
        shop_domain: "sweers.yangaa.store",
        primary_domain: "thecavallo.store",
      }),
    ).toContain("sweers");
    expect(
      storefrontPath({
        shop_domain: "sweers.yangaa.store",
        primary_domain: "thecavallo.store",
      }),
    ).not.toContain("thecavallo.store");
  });
});

