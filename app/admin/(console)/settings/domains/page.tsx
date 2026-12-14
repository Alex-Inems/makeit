"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/admin/ui";

type DomainRow = { id: string; host: string; kind: string; ssl_enabled: boolean };
type DnsRecord = { type: string; name: string; value: string };

export default function DomainsPage() {
  const [host, setHost] = useState("");
  const [domains, setDomains] = useState<DomainRow[]>([]);
  const [platformLink, setPlatformLink] = useState("");
  const [publicLink, setPublicLink] = useState("");
  const [target, setTarget] = useState("");
  const [autoConnect, setAutoConnect] = useState(false);
  const [dns, setDns] = useState<{ host: string; target: string; records: DnsRecord[] } | null>(null);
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
    setSaved(json.verified ? "Domain verified — HTTPS should be ready." : "Still waiting on DNS. Recheck in a few minutes.");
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
    setSaved("Domain removed.");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Shop link" subtitle="Your free MAKEIT link plus an optional custom domain." />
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

      {(dns || target) && (
        <Card className="mb-4 space-y-3 p-4">
          <h2 className="text-[15px] font-semibold">DNS setup</h2>
          <p className="text-[13px] text-muted">
            In your domain registrar, add these records. Once they propagate, HTTPS turns on automatically
            {verified === true ? " — already verified." : "."}
          </p>
          <ul className="space-y-2 text-[13px]">
            {(dns?.records || [{ type: "CNAME", name: "www", value: target }]).map((row) => (
              <li key={`${row.type}-${row.name}`} className="rounded-xl border border-line px-3 py-2">
                <span className="font-medium">{row.type}</span> · {row.name} → {row.value}
              </li>
            ))}
          </ul>
          {dns?.host ? (
            <Button variant="secondary" disabled={busy} onClick={() => void checkDns(dns.host)}>
              {busy ? "Checking…" : "Check DNS / SSL"}
            </Button>
          ) : null}
        </Card>
      )}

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
                      {row.kind === "primary" ? "Primary" : isPlatform ? "MAKEIT link" : "Alias"}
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
