"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";

type Detail = {
  id: string;
  name: string;
  description: string | null;
  repo_url: string;
  homepage_url: string | null;
  clone_url: string | null;
  stars: number;
  forks: number;
  language: string | null;
  industry: string | null;
  status: string;
  licence_spdx: string | null;
  attribution: string | null;
  last_pushed_at: string | null;
  review_notes: string | null;
  validation: {
    accessible?: boolean;
    has_website_source?: boolean;
    has_project_structure?: boolean;
    has_licence?: boolean;
    previewable?: boolean;
    has_landing_page?: boolean;
    has_major_components?: boolean;
    major_components?: string[];
    missing_components?: string[];
    screenshot_captured?: boolean;
    reasons?: string[];
    files?: string[];
  };
  template_categories: { name: string } | null;
  template_frameworks: { name: string } | null;
  template_licences: {
    name: string;
    reuse_class: string;
    allows_commercial: boolean | null;
    requires_attribution: boolean;
    notes: string | null;
  } | null;
  template_screenshots: Array<{ id: string; url: string | null; kind?: string; captured_at?: string }>;
  template_components: Array<{ id: string; name: string; kind: string | null; notes: string | null }>;
};

export default function TemplateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<Detail | null>(null);
  const [notes, setNotes] = useState("");

  async function load() {
    const res = await fetch(`/api/templates/${id}`);
    const json = await res.json();
    setRow(json.template);
    setNotes(json.template?.review_notes ?? "");
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function setStatus(status: "approved" | "rejected") {
    await fetch(`/api/templates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, review_notes: notes }),
    });
    await load();
  }

  if (!row) return <p className="text-sm text-muted">Loading…</p>;

  return (
    <div className="max-w-3xl">
      <Link href="/dashboard/templates" className="text-sm text-muted hover:text-ink">
        ← Templates
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">{row.name}</h1>
      <p className="mt-2 text-sm text-muted">{row.description}</p>

      <section className="mt-8 grid gap-4 md:grid-cols-[1fr_180px]">
        {["desktop", "mobile"].map((kind) => {
          const shot = row.template_screenshots?.find((item) => item.kind === kind);
          return (
            <div key={kind} className="overflow-hidden rounded-xl border border-line bg-panel">
              {shot?.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${shot.url}?t=${shot.captured_at ?? row.id}`}
                  alt={`${row.name} ${kind} screenshot`}
                  className="w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-56 items-center justify-center text-sm text-muted">No {kind} shot</div>
              )}
              <p className="border-t border-line px-4 py-2 text-xs text-muted">
                {kind === "desktop" ? "Desktop full page" : "Mobile"} · Cloudflare R2
                {row.status === "approved" ? " · kept" : " · discarded if rejected"}
              </p>
            </div>
          );
        })}
      </section>

      <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
        <Field label="Gallery listing">
          <a className="underline" href={row.repo_url} target="_blank" rel="noreferrer">
            {row.repo_url}
          </a>
        </Field>
        <Field label="Live website">
          {row.homepage_url ? (
            <a className="underline" href={row.homepage_url} target="_blank" rel="noreferrer">
              {row.homepage_url}
            </a>
          ) : (
            "None listed"
          )}
        </Field>
        <Field label="Framework">{row.template_frameworks?.name ?? row.language ?? "—"}</Field>
        <Field label="Industry / category">
          {row.industry ?? "—"} / {row.template_categories?.name ?? "—"}
        </Field>
        <Field label="Stars / forks">
          {row.stars} / {row.forks}
        </Field>
        <Field label="Last pushed">{row.last_pushed_at ? new Date(row.last_pushed_at).toLocaleDateString() : "—"}</Field>
        <Field label="Status">{row.status}</Field>
        <Field label="Licence SPDX">{row.licence_spdx ?? "NOASSERTION"}</Field>
      </dl>

      <section className="mt-10 rounded-xl border border-line bg-panel p-5">
        <h2 className="text-sm font-medium tracking-wide uppercase">Licence review</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {row.template_licences?.name ?? "No mapped licence"}. Reuse class:{" "}
          {row.template_licences?.reuse_class ?? "unknown"}. Commercial use:{" "}
          {row.template_licences?.allows_commercial === true
            ? "possibly, with attribution — still not a redistribution grant for our dataset"
            : row.template_licences?.allows_commercial === false
              ? "no"
              : "unknown, do not ship"}
          .
        </p>
        <p className="mt-3 text-xs leading-5 text-muted">{row.attribution}</p>
        {row.template_licences?.notes ? (
          <p className="mt-2 text-xs text-muted">{row.template_licences.notes}</p>
        ) : null}
      </section>

      <section className="mt-6 rounded-xl border border-line bg-panel p-5">
        <h2 className="text-sm font-medium tracking-wide uppercase">Validation</h2>
        <ul className="mt-3 space-y-1 text-sm">
          <li>Accessible: {String(row.validation?.accessible ?? "—")}</li>
          <li>Website source: {String(row.validation?.has_website_source ?? "—")}</li>
          <li>Project structure: {String(row.validation?.has_project_structure ?? "—")}</li>
          <li>Landing page: {String(row.validation?.has_landing_page ?? "—")}</li>
          <li>Major components: {String(row.validation?.has_major_components ?? "—")}</li>
          <li>Licence present: {String(row.validation?.has_licence ?? "—")}</li>
          <li>Previewable: {String(row.validation?.previewable ?? "—")}</li>
        </ul>
        {row.template_components?.length ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {row.template_components.map((item) => (
              <li key={item.id} className="rounded-full border border-line px-3 py-1 text-xs">
                {item.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted">No major page components recorded.</p>
        )}
        {row.validation?.reasons?.length ? (
          <ul className="mt-3 list-disc pl-5 text-xs text-muted">
            {row.validation.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : null}
      </section>

      <label className="mt-8 block text-sm">
        Review notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="mt-2 min-h-24 w-full rounded-lg border border-line bg-panel p-3"
        />
      </label>
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => void setStatus("approved")}
          className="h-10 rounded-full bg-accent px-5 text-sm text-white"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={() => void setStatus("rejected")}
          className="h-10 rounded-full border border-line px-5 text-sm"
        >
          Reject
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-1 break-all">{children}</dd>
    </div>
  );
}
