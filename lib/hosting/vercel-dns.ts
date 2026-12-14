/** Pure Vercel DNS defaults — safe to import from tests and server modules. */

export type DnsRecord = { type: string; name: string; value: string };

export type VercelDnsHint = {
  target: string;
  records: DnsRecord[];
};

/** Standard Vercel DNS when the Domains config API is unavailable. */
export function vercelDefaultDns(host: string): VercelDnsHint {
  const labels = host.split(".");
  const isApex = labels.length <= 2;
  if (isApex) {
    return {
      target: "76.76.21.21",
      records: [
        { type: "A", name: "@", value: "76.76.21.21" },
        { type: "CNAME", name: "www", value: "cname.vercel-dns.com" },
      ],
    };
  }
  return {
    target: "cname.vercel-dns.com",
    records: [{ type: "CNAME", name: labels[0] || "www", value: "cname.vercel-dns.com" }],
  };
}
