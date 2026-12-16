import { describe, expect, it } from "vitest";
import { dnsHostLabel, isApexHost, splitDnsValues, vercelDefaultDns } from "./vercel-dns";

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

describe("splitDnsValues", () => {
  it("splits comma-joined IPs into separate values", () => {
    expect(splitDnsValues("216.198.79.1,64.29.17.1")).toEqual(["216.198.79.1", "64.29.17.1"]);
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

  it("uses separate A records for apex domains", () => {
    const dns = vercelDefaultDns("brand.com");
    expect(dns.apex).toBe(true);
    expect(dns.records.filter((r) => r.type === "A").map((r) => r.value)).toEqual([
      "216.198.79.1",
      "64.29.17.1",
    ]);
    expect(dns.records.some((r) => r.type === "CNAME" && r.name === "www")).toBe(true);
  });

  it("uses A for multi-part TLD apex (not CNAME)", () => {
    const dns = vercelDefaultDns("brand.co.uk");
    expect(dns.apex).toBe(true);
    expect(dns.records[0]?.type).toBe("A");
    expect(dns.records[0]?.name).toBe("@");
  });
});
