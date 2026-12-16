import "server-only";

import {
  apexARecordHint,
  dnsHostLabel,
  isApexHost,
  splitDnsValues,
  vercelDefaultDns,
  type DnsRecord,
  type VercelDnsHint,
} from "@/lib/hosting/vercel-dns";

export { vercelDefaultDns } from "@/lib/hosting/vercel-dns";

function pickRankedValues(
  rows: Array<string | { value?: string | string[]; rank?: number }> | undefined,
): string[] {
  if (!rows?.length) return [];
  const ranked = [...rows].sort((a, b) => {
    const ra = typeof a === "object" && a ? Number(a.rank ?? 99) : 99;
    const rb = typeof b === "object" && b ? Number(b.rank ?? 99) : 99;
    return ra - rb;
  });
  const out: string[] = [];
  for (const row of ranked) {
    if (typeof row === "string") {
      out.push(...splitDnsValues(row));
      continue;
    }
    const value = row?.value;
    if (Array.isArray(value)) {
      for (const item of value) out.push(...splitDnsValues(String(item || "")));
    } else if (value) {
      out.push(...splitDnsValues(String(value)));
    }
  }
  return [...new Set(out.filter(Boolean))];
}

type VercelVerification = { domain: string; reason?: string; type: string; value: string };

type VercelDomainResult = {
  name: string;
  verified: boolean;
  verification?: VercelVerification[];
};

function token() {
  return process.env.VERCEL_TOKEN?.trim() || process.env.VERCEL_API_TOKEN?.trim() || "";
}

function projectId() {
  return process.env.VERCEL_PROJECT_ID?.trim() || process.env.VERCEL_PROJECT_ID_OR_NAME?.trim() || "";
}

function teamId() {
  return process.env.VERCEL_TEAM_ID?.trim() || process.env.VERCEL_ORG_ID?.trim() || "";
}

export function vercelDomainsConfigured() {
  return Boolean(token() && projectId());
}

function apiUrl(path: string) {
  const url = new URL(`https://api.vercel.com${path}`);
  const team = teamId();
  if (team) url.searchParams.set("teamId", team);
  return url.toString();
}

async function vercelFetch(path: string, init?: RequestInit) {
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
    error?: { message?: string; code?: string };
    message?: string;
  };
  return { res, json };
}

function errorMessage(json: { error?: { message?: string }; message?: string }, fallback: string) {
  return json.error?.message || json.message || fallback;
}

export async function getVercelDnsHints(host: string): Promise<VercelDnsHint> {
  const fallback = vercelDefaultDns(host);
  if (!vercelDomainsConfigured()) return fallback;
  try {
    const project = encodeURIComponent(projectId());
    const { res, json } = await vercelFetch(
      `/v6/domains/${encodeURIComponent(host)}/config?projectIdOrName=${project}`,
    );
    if (!res.ok) return fallback;

    const cnameValues = pickRankedValues(
      (json.recommendedCNAME || json.cnames) as Array<string | { value?: string | string[]; rank?: number }> | undefined,
    );
    const ipv4Values = pickRankedValues(
      (json.recommendedIPv4 || json.aValues) as Array<string | { value?: string | string[]; rank?: number }> | undefined,
    );
    const cnameValue = cnameValues[0] || "cname.vercel-dns.com";
    const ips = ipv4Values.length ? ipv4Values : fallback.records.filter((r) => r.type === "A").map((r) => r.value);

    if (isApexHost(host)) {
      const aRecords: DnsRecord[] = ips.map((value) => ({
        type: "A",
        name: "@",
        value,
        hint: apexARecordHint(ips.length > 1),
      }));
      return {
        target: ips[0] || fallback.target,
        apex: true,
        records: [
          ...aRecords,
          {
            type: "CNAME",
            name: "www",
            value: cnameValue,
            hint: "Optional but recommended so www also opens your shop.",
          },
        ],
      };
    }
    const name = dnsHostLabel(host);
    return {
      target: cnameValue,
      apex: false,
      records: [
        {
          type: "CNAME",
          name,
          value: cnameValue,
          hint: "Subdomains use CNAME, not an A record. If an A record already exists for this name, remove it first.",
        },
      ],
    };
  } catch {
    return fallback;
  }
}

export async function addVercelProjectDomain(host: string): Promise<VercelDomainResult & { skipped?: boolean }> {
  if (!vercelDomainsConfigured()) {
    return { name: host, verified: false, skipped: true };
  }
  const project = encodeURIComponent(projectId());
  const { res, json } = await vercelFetch(`/v10/projects/${project}/domains`, {
    method: "POST",
    body: JSON.stringify({ name: host }),
  });

  // Already on this project — treat as success and refresh status.
  if (res.status === 409) {
    const existing = await getVercelProjectDomain(host);
    if (existing) return existing;
    return { name: host, verified: false };
  }

  if (!res.ok) {
    throw new Error(errorMessage(json, "Could not register domain with the host."));
  }

  const result: VercelDomainResult = {
    name: String(json.name || host),
    verified: Boolean(json.verified),
    verification: Array.isArray(json.verification) ? (json.verification as VercelVerification[]) : undefined,
  };

  if (!result.verified) {
    const verified = await verifyVercelProjectDomain(host);
    if (verified) return verified;
  }
  return result;
}

export async function getVercelProjectDomain(host: string): Promise<VercelDomainResult | null> {
  if (!vercelDomainsConfigured()) return null;
  const project = encodeURIComponent(projectId());
  const { res, json } = await vercelFetch(`/v9/projects/${project}/domains/${encodeURIComponent(host)}`);
  if (res.status === 404) return null;
  if (!res.ok) return null;
  return {
    name: String(json.name || host),
    verified: Boolean(json.verified),
    verification: Array.isArray(json.verification) ? (json.verification as VercelVerification[]) : undefined,
  };
}

export async function verifyVercelProjectDomain(host: string): Promise<VercelDomainResult | null> {
  if (!vercelDomainsConfigured()) return null;
  const project = encodeURIComponent(projectId());
  const { res, json } = await vercelFetch(`/v9/projects/${project}/domains/${encodeURIComponent(host)}/verify`, {
    method: "POST",
  });
  if (!res.ok) return getVercelProjectDomain(host);
  return {
    name: String(json.name || host),
    verified: Boolean(json.verified),
    verification: Array.isArray(json.verification) ? (json.verification as VercelVerification[]) : undefined,
  };
}

export async function removeVercelProjectDomain(host: string) {
  if (!vercelDomainsConfigured()) return { skipped: true as const };
  const project = encodeURIComponent(projectId());
  const { res, json } = await vercelFetch(`/v9/projects/${project}/domains/${encodeURIComponent(host)}`, {
    method: "DELETE",
  });
  if (res.status === 404) return { skipped: false as const, missing: true as const };
  if (!res.ok) {
    throw new Error(errorMessage(json, "Could not remove domain from the host."));
  }
  return { skipped: false as const, missing: false as const };
}
