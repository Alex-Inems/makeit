"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/admin/ui";

type DomainRow = { id: string; host: string; kind: string; ssl_enabled: boolean };
type DnsRecord = { type: string; name: string; value: string; hint?: string };
type VerificationRow = { domain?: string; reason?: string; type: string; value: string };
type DnsBundle = {
  host: string;
  target: string;
  apex?: boolean;
  records: DnsRecord[];
};

function CopyValue({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="dns-copy-row">
      <div className="min-w-0">
        <p className="dns-copy-label">{label}</p>
        <p className="dns-copy-value" title={value}>
          {value}
        </p>
      </div>
      <button type="button" className="dns-copy-btn" onClick={() => void copy()}>
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export default function DomainsPage() {
  const [host, setHost] = useState("");
  const [domains, setDomains] = useState<DomainRow[]>([]);
  const [platformLink, setPlatformLink] = useState("");
  const [publicLink, setPublicLink] = useState("");
  const [target, setTarget] = useState("");
  const [autoConnect, setAutoConnect] = useState(false);
  const [dns, setDns] = useState<DnsBundle | null>(null);
  const [verification, setVerification] = useState<VerificationRow[]>([]);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/shop/domains");
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not load domains");
      return;
    }
    setDomains(json.domains || []);
    setPlatformLink(json.shop?.platform_link || "");
    setPublicLink(json.shop?.public_link || json.shop?.platform_link || "");
    setTarget(json.target || "");
    setAutoConnect(Boolean(json.auto_connect));

    const custom = (json.domains || []).find(
      (row: DomainRow) => row.kind === "primary" && !(json.shop?.platform_link || "").includes(row.host),
    ) as DomainRow | undefined;
    if (custom?.host) {
      const check = await fetch("/api/shop/domains", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host: custom.host, action: "verify" }),
      });
      const status = await check.json().catch(() => ({}));
      if (check.ok) {
        if (status.dns) setDns(status.dns);
        setVerified(Boolean(status.verified));
        setVerification(Array.isArray(status.verification) ? status.verification : []);
      }
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function addDomain(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSaved("");
    setVerified(null);
    setVerification([]);
    const res = await fetch("/api/shop/domains", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ host, make_primary: true }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not add domain");
      return;
    }
    setDomains(json.domains || []);
    setDns(json.dns || null);
    setPublicLink(json.public_link || "");
    setVerified(typeof json.hosting?.verified === "boolean" ? json.hosting.verified : null);
    setVerification(Array.isArray(json.hosting?.verification) ? json.hosting.verification : []);
    if (json.hosting?.skipped) {
      setSaved("Domain saved. Platform hosting isn’t configured yet — DNS alone won’t finish SSL until Vercel is connected.");
    } else if (json.hosting?.verified) {
      setSaved("Domain connected and verified. You’re live once DNS has propagated.");
    } else {
      setSaved("Domain registered. Point DNS as below — SSL finishes automatically after that.");
    }
    setHost("");
  }

  async function makePrimary(domainHost: string) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/shop/domains", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ host: domainHost, action: "primary" }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not update");
      return;
    }
    setDomains(json.domains || []);
    setPublicLink(json.public_link || "");
    setSaved("Primary shop link updated.");
  }

  async function checkDns(domainHost: string) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/shop/domains", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ host: domainHost, action: "verify" }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not check domain");
      return;
    }
    if (json.dns) setDns(json.dns);
    setVerified(Boolean(json.verified));
    setVerification(Array.isArray(json.verification) ? json.verification : []);
    if (json.verified) {
      setSaved("Domain verified — HTTPS should be ready.");
    } else {
      setSaved("Still waiting on DNS. Match the records below exactly, then recheck in a few minutes.");
    }
  }

  async function remove(domainHost: string) {
    if (!window.confirm(`Remove ${domainHost}?`)) return;
    setBusy(true);
    setError("");
    const res = await fetch("/api/shop/domains", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ host: domainHost }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not remove");
      return;
    }
    setDomains(json.domains || []);
    setPublicLink(json.public_link || "");
    setDns(null);
    setVerified(null);
    setVerification([]);
    setSaved("Domain removed.");
  }

  const records = dns?.records?.length
    ? dns.records
    : target
      ? [{ type: "CNAME", name: "www", value: target, hint: "Add your domain first to get exact records." }]
      : [];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Custom Domain Settings" subtitle="Get a custom subdomain like demo.yangaa.com for your store, sales pages, and products." />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      {saved ? <p className="mb-3 text-sm text-accent">{saved}</p> : null}

      <Card className="mb-4 space-y-2 p-4">
        <p className="text-[13px] text-muted">People can always open your shop here</p>
        <p className="break-all text-[15px] font-medium">{platformLink || "—"}</p>
        {publicLink && publicLink !== platformLink ? (
          <>
            <p className="mt-3 text-[13px] text-muted">Primary link (what you share)</p>
            <p className="break-all text-[15px] font-semibold">{publicLink}</p>
          </>
        ) : null}
      </Card>

      <Card className="mb-4 p-4">
        <h2 className="text-[15px] font-semibold">Connect a custom domain</h2>
        <p className="mt-1 text-[13px] text-muted">
          Use your own name, like shop.yourbrand.com. After you add it, only DNS at your registrar is left.
        </p>
        <form onSubmit={addDomain} className="mt-4 space-y-3">
          <Field label="Domain">
            <input
              className={inputClass}
              value={host}
              onChange={(event) => setHost(event.target.value)}
              placeholder="shop.yourbrand.com"
              required
            />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Add domain"}
          </Button>
        </form>
        {!autoConnect ? (
          <p className="mt-3 text-[12px] text-muted">
            Auto-connect isn’t configured on this install yet (needs Vercel token + project id).
          </p>
        ) : null}
      </Card>

      {records.length > 0 ? (
        <Card className="mb-4 space-y-4 p-4">
          <div>
            <h2 className="text-[15px] font-semibold">DNS setup</h2>
            <p className="mt-1 text-[13px] text-muted">
              In your domain registrar, add these records exactly. Tap Copy for each value.
              {verified === true ? " Already verified." : ""}
            </p>
          </div>

          {dns?.apex ? (
            <div className="dns-tip">
              <p className="font-medium">Why this uses A record(s)</p>
              <p className="mt-1">
                Root domains (like <span className="font-medium">{dns.host}</span>) can’t use a CNAME. Add each{" "}
                <strong>A</strong> record below separately — same Name (<code>@</code> or blank), one IP per row.
                Never paste comma-separated IPs into a single value.
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>Wrong: one value like <code>216.198.79.1,64.29.17.1</code></li>
                <li>Wrong: CNAME on the root / @</li>
                <li>Wrong: old parking IP still pointing elsewhere</li>
                <li>Right: two A rows if two IPs are listed — copy each IP on its own</li>
              </ul>
            </div>
          ) : dns?.host ? (
            <div className="dns-tip">
              <p className="font-medium">Why this uses a CNAME (not A)</p>
              <p className="mt-1">
                <span className="font-medium">{dns.host}</span> is a subdomain. Use a <strong>CNAME</strong> only.
                An A record on that name will fail verification — delete any A/AAAA for the same name first.
              </p>
            </div>
          ) : null}

          <ul className="dns-record-list">
            {records.map((row) => (
              <li key={`${row.type}-${row.name}-${row.value}`} className="dns-record-card">
                <div className="dns-record-badge">{row.type}</div>
                <CopyValue label="Name / host" value={row.name} />
                <CopyValue label="Value / points to" value={row.value} />
                {row.hint ? <p className="dns-record-hint">{row.hint}</p> : null}
              </li>
            ))}
          </ul>

          {verification.length > 0 && verified !== true ? (
            <div className="space-y-3">
              <div>
                <h3 className="text-[14px] font-semibold">Extra verification records</h3>
                <p className="mt-1 text-[12px] text-muted">
                  Your host asked for these as well (often a TXT). Add them, wait a few minutes, then check again.
                </p>
              </div>
              <ul className="dns-record-list">
                {verification.map((row) => (
                  <li key={`${row.type}-${row.value}`} className="dns-record-card">
                    <div className="dns-record-badge">{row.type}</div>
                    {row.domain ? <CopyValue label="Name / host" value={row.domain} /> : null}
                    <CopyValue label="Value" value={row.value} />
                    {row.reason ? <p className="dns-record-hint">{row.reason}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {dns?.host ? (
            <Button variant="secondary" disabled={busy} onClick={() => void checkDns(dns.host)}>
              {busy ? "Checking…" : "Check DNS / SSL"}
            </Button>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <div className="px-4 py-3">
          <h2 className="text-[15px] font-semibold">Connected domains</h2>
        </div>
        <ul>
          {domains.length === 0 ? (
            <li className="px-4 pb-4 text-[13px] text-muted">No domains yet.</li>
          ) : (
            domains.map((row) => {
              const isPlatform = platformLink.includes(row.host);
              return (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{row.host}</p>
                    <p className="text-[12px] text-muted">
                      {row.kind === "primary" ? "Primary" : isPlatform ? "Yangaa link" : "Alias"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!isPlatform ? (
                      <Button variant="secondary" disabled={busy} onClick={() => void checkDns(row.host)}>
                        Check
                      </Button>
                    ) : null}
                    {row.kind !== "primary" && !isPlatform ? (
                      <Button variant="secondary" disabled={busy} onClick={() => void makePrimary(row.host)}>
                        Make primary
                      </Button>
                    ) : null}
                    {!isPlatform ? (
                      <Button variant="secondary" disabled={busy} onClick={() => void remove(row.host)}>
                        Remove
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </Card>
    </div>
  );
}
