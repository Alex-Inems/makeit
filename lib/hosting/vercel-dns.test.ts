import { describe, expect, it } from "vitest";
import { vercelDefaultDns } from "./vercel-dns";

describe("vercelDefaultDns", () => {
  it("uses CNAME for subdomains", () => {
    expect(vercelDefaultDns("shop.brand.com")).toEqual({
      target: "cname.vercel-dns.com",
      records: [{ type: "CNAME", name: "shop", value: "cname.vercel-dns.com" }],
    });
  });

  it("uses A + www CNAME for apex domains", () => {
    expect(vercelDefaultDns("brand.com")).toEqual({
      target: "76.76.21.21",
      records: [
        { type: "A", name: "@", value: "76.76.21.21" },
        { type: "CNAME", name: "www", value: "cname.vercel-dns.com" },
      ],
    });
  });
});
