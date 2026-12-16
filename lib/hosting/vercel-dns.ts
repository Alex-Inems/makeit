/** Pure Vercel DNS defaults — safe to import from tests and server modules. */

export type DnsRecord = {
  type: string;
  name: string;
  value: string;
  /** Short tip for registrars / common mistakes */
  hint?: string;
};

export type VercelDnsHint = {
  target: string;
  records: DnsRecord[];
  apex: boolean;
};

/** Common multi-part public suffixes (apex = registrable domain, not a subdomain). */
const MULTIPART_TLDS = new Set([
  "ac.uk",
  "co.uk",
  "gov.uk",
  "ltd.uk",
  "me.uk",
  "net.uk",
  "org.uk",
  "plc.uk",
  "com.au",
  "net.au",
  "org.au",
  "co.nz",
  "co.za",
  "com.ng",
  "com.gh",
  "co.ke",
  "or.ke",
  "com.br",
  "co.jp",
  "ne.jp",
  "or.jp",
  "com.mx",
  "com.ar",
  "com.tr",
  "co.in",
  "com.sg",
  "com.hk",
  "com.tw",
]);

export function isApexHost(host: string) {
  const labels = host.toLowerCase().split(".").filter(Boolean);
  if (labels.length <= 1) return true;
  if (labels.length === 2) return true;
  const suffix2 = labels.slice(-2).join(".");
  if (MULTIPART_TLDS.has(suffix2) && labels.length === 3) return true;
  return false;
}

export function dnsHostLabel(host: string) {
  const labels = host.toLowerCase().split(".").filter(Boolean);
  if (isApexHost(host)) return "@";
  const suffix2 = labels.slice(-2).join(".");
  const drop = MULTIPART_TLDS.has(suffix2) ? 2 : 1;
  return labels.slice(0, Math.max(1, labels.length - drop - 1)).join(".") || labels[0] || "www";
}

/** Split API quirks like "216.198.79.1,64.29.17.1" into one value per record. */
export function splitDnsValues(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return [
    ...new Set(
      raw
        .split(/[\s,;]+/)
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  ];
}

export function apexARecordHint(multi: boolean) {
  if (multi) {
    return "Add each IP as its own A record (same Name @). Do not paste both IPs into one value.";
  }
  return "Root domain only. Name is usually @ or left blank — not your full domain. Value must be this IP, not a hostname.";
}

/** Standard Vercel DNS when the Domains config API is unavailable. */
export function vercelDefaultDns(host: string): VercelDnsHint {
  const apex = isApexHost(host);
  if (apex) {
    // Current Vercel apex targets (project may return different IPs via the Domains API).
    const ips = ["216.198.79.1", "64.29.17.1"];
    return {
      target: ips[0],
      apex: true,
      records: [
        ...ips.map((value) => ({
          type: "A",
          name: "@",
          value,
          hint: apexARecordHint(true),
        })),
        {
          type: "CNAME",
          name: "www",
          value: "cname.vercel-dns.com",
          hint: "Optional but recommended so www also opens your shop.",
        },
      ],
    };
  }
  const name = dnsHostLabel(host);
  return {
    target: "cname.vercel-dns.com",
    apex: false,
    records: [
      {
        type: "CNAME",
        name,
        value: "cname.vercel-dns.com",
        hint: "Subdomains use CNAME, not an A record. If an A record already exists for this name, remove it first.",
      },
    ],
  };
}
