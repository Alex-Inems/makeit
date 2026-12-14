import { describe, expect, it } from "vitest";
import { dnsHostLabel, isApexHost, vercelDefaultDns } from "./vercel-dns";

describe("isApexHost", () => {
  it("treats simple two-label hosts as apex", () => {
    expect(isApexHost("brand.com")).toBe(true);
  });

  it("treats multi-part TLD registrable domains as apex", () => {
    expect(isApexHost("brand.co.uk")).toBe(true);
    expect(isApexHost("shop.com.ng")).toBe(true);
  });

  it("treats subdomains as not apex", () => {
    expect(isApexHost("shop.brand.com")).toBe(false);
    expect(isApexHost("www.brand.co.uk")).toBe(false);
  });
});

describe("dnsHostLabel", () => {
  it("uses @ for apex", () => {
    expect(dnsHostLabel("brand.com")).toBe("@");
    expect(dnsHostLabel("brand.co.uk")).toBe("@");
  });

  it("uses the subdomain label", () => {
    expect(dnsHostLabel("shop.brand.com")).toBe("shop");
    expect(dnsHostLabel("shop.brand.co.uk")).toBe("shop");
  });
});

describe("vercelDefaultDns", () => {
  it("uses CNAME for subdomains", () => {
    expect(vercelDefaultDns("shop.brand.com")).toMatchObject({
      target: "cname.vercel-dns.com",
      apex: false,
      records: [{ type: "CNAME", name: "shop", value: "cname.vercel-dns.com" }],
    });
  });

  it("uses A + www CNAME for apex domains", () => {
    expect(vercelDefaultDns("brand.com")).toMatchObject({
      target: "76.76.21.21",
      apex: true,
      records: [
        { type: "A", name: "@", value: "76.76.21.21" },
        { type: "CNAME", name: "www", value: "cname.vercel-dns.com" },
      ],
    });
  });

  it("uses A for multi-part TLD apex (not CNAME)", () => {
    const dns = vercelDefaultDns("brand.co.uk");
    expect(dns.apex).toBe(true);
    expect(dns.records[0]).toMatchObject({ type: "A", name: "@", value: "76.76.21.21" });
  });
});
