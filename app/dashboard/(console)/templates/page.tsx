"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Row = {
  id: string;
  name: string;
  repo_url: string;
  homepage_url: string | null;
  stars: number;
  status: string;
  industry: string | null;
  licence_spdx: string | null;
  last_pushed_at: string | null;
  validation: { has_landing_page?: boolean; has_major_components?: boolean; major_components?: string[] };
  template_frameworks: { name: string } | null;
  template_categories: { name: string } | null;
  template_licences: { allows_commercial: boolean | null; reuse_class: string } | null;
  template_screenshots: Array<{ id: string; url: string | null; kind?: string; captured_at?: string }>;
};

export default function TemplatesPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [industry, setIndustry] = useState("");
  const [framework, setFramework] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [lookups, setLookups] = useState<{
    frameworks: Array<{ slug: string; name: string }>;
  }>({ frameworks: [] });

  async function load() {
    const params = new URLSearchParams();
    if (industry) params.set("industry", industry);
    if (framework) params.set("framework", framework);
    if (status) params.set("status", status);
    if (q) params.set("q", q);
    const res = await fetch(`/api/templates?${params.toString()}`);
    const json = await res.json();
    setRows(json.templates ?? []);
  }

  useEffect(() => {
    void fetch("/api/lookups")
      .then((res) => res.json())
      .then(setLookups);
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(id);
  }, [industry, framework, status]);

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Templates</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void load();
          }}
          placeholder="Search name or repo"
          className="h-10 rounded-lg border border-line bg-panel px-3 text-sm"
        />
        <select value={industry} onChange={(event) => setIndustry(event.target.value)} className="h-10 rounded-lg border border-line px-3 text-sm">
          <option value="">All industries</option>
          {["saas", "ecommerce", "restaurant", "hotel", "real_estate", "agency", "portfolio", "business", "generic"].map(
            (item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ),
          )}
        </select>
        <select value={framework} onChange={(event) => setFramework(event.target.value)} className="h-10 rounded-lg border border-line px-3 text-sm">
          <option value="">All frameworks</option>
          {lookups.frameworks.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border border-line px-3 text-sm">
          <option value="">All statuses</option>
          {["discovered", "inspecting", "validated", "approved", "rejected", "duplicate"].map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-panel">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-4 py-3">Preview</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Landing</th>
              <th className="px-4 py-3">Industry</th>
              <th className="px-4 py-3">Framework</th>
              <th className="px-4 py-3">Licence</th>
              <th className="px-4 py-3">Stars</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const desktop =
                row.template_screenshots?.find((shot) => shot.kind === "desktop") ?? row.template_screenshots?.[0];
              return (
              <tr key={row.id} className="border-b border-line/70">
                <td className="px-4 py-3">
                  {desktop?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`${desktop.url}?t=${desktop.captured_at ?? row.id}`}
                      alt=""
                      className="h-16 w-24 rounded-md border border-line object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-16 w-24 items-center justify-center rounded-md border border-dashed border-line text-[10px] text-muted">
                      No shot
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Link href={`/dashboard/templates/${row.id}`} className="font-medium hover:text-accent">
                    {row.name}
                  </Link>
                  <p className="text-xs text-muted">{row.homepage_url ?? row.repo_url}</p>
                </td>
                <td className="px-4 py-3 text-xs text-muted">
                  {row.validation?.has_landing_page ? "Yes" : "No"}
                  {row.validation?.major_components?.length
                    ? ` · ${row.validation.major_components.length} parts`
                    : ""}
                </td>
                <td className="px-4 py-3 text-muted">{row.industry ?? "—"}</td>
                <td className="px-4 py-3 text-muted">{row.template_frameworks?.name ?? "—"}</td>
                <td className="px-4 py-3">
                  <span className="text-muted">{row.licence_spdx ?? "none"}</span>
                  {row.template_licences?.allows_commercial === false ? (
                    <span className="ml-2 text-xs text-red-700">not commercial</span>
                  ) : null}
                </td>
                <td className="px-4 py-3">{row.stars}</td>
                <td className="px-4 py-3">{row.status}</td>
              </tr>
            );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
