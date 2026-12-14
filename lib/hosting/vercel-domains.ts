type VercelVerification = { domain: string; reason?: string; type: string; value: string };

type VercelDomainResult = {
  name: string;
  verified: boolean;
  verification?: VercelVerification[];
};

type VercelDnsHint = {
  target: string;
  records: { type: string; name: string; value: string }[];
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

/** Standard Vercel DNS when config API is unavailable. */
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

export async function getVercelDnsHints(host: string): Promise<VercelDnsHint> {
  if (!vercelDomainsConfigured()) return vercelDefaultDns(host);
  try {
    const { res, json } = await vercelFetch(`/v6/domains/${encodeURIComponent(host)}/config`);
    if (!res.ok) return vercelDefaultDns(host);
    const cnames = (json.recommendedCNAME || json.cnames) as Array<string | { value?: string; rank?: number }> | undefined;
    const aValues = (json.recommendedIPv4 || json.aValues) as Array<string | { value?: string }> | undefined;
    const cnameValue =
      (typeof cnames?.[0] === "string" ? cnames[0] : cnames?.[0]?.value) || "cname.vercel-dns.com";
    const aValue =
      (typeof aValues?.[0] === "string" ? aValues[0] : aValues?.[0]?.value) || "76.76.21.21";
    const labels = host.split(".");
    const isApex = labels.length <= 2;
    if (isApex) {
      return {
        target: aValue,
        records: [
          { type: "A", name: "@", value: aValue },
          { type: "CNAME", name: "www", value: cnameValue },
        ],
      };
    }
    return {
      target: cnameValue,
      records: [{ type: "CNAME", name: labels[0] || "www", value: cnameValue }],
    };
  } catch {
    return vercelDefaultDns(host);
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
