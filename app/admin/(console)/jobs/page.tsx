"use client";

import { useEffect, useState } from "react";

type Job = {
  id: string;
  type: string;
  status: string;
  query: string | null;
  progress: { found: number; inserted: number; updated: number; skipped: number; errors: number };
  error: string | null;
  created_at: string;
};

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [lookups, setLookups] = useState<{
    categories: Array<{ slug: string; name: string }>;
    frameworks: Array<{ slug: string; name: string }>;
  }>({ categories: [], frameworks: [] });
  const [type, setType] = useState("discover");
  const [source, setSource] = useState("galleries");
  const [categorySlug, setCategorySlug] = useState("");
  const [frameworkSlug, setFrameworkSlug] = useState("");
  const [limit, setLimit] = useState("2000");

  async function load() {
    const res = await fetch("/api/jobs");
    const json = await res.json();
    setJobs(json.jobs ?? []);
  }

  useEffect(() => {
    void fetch("/api/lookups")
      .then((res) => res.json())
      .then(setLookups);
    void load();
    const id = window.setInterval(() => void load(), 3000);
    return () => window.clearInterval(id);
  }, []);

  async function start() {
    await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        source: type === "discover" ? source : undefined,
        categorySlug: categorySlug || undefined,
        frameworkSlug: frameworkSlug || undefined,
        limit: type === "discover" && limit ? Number(limit) : undefined,
      }),
    });
    await load();
  }

  async function patch(id: string, status: "paused" | "running" | "cancelled") {
    await fetch(`/api/jobs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Jobs</h1>
      <p className="mt-2 text-sm text-muted">
        Discover live websites from design galleries (Landbook first), then screenshot desktop and
        mobile into Cloudflare R2. One gallery page or one site per tick. Limit defaults to 2000.
      </p>

      <div className="mt-8 flex flex-wrap gap-3 rounded-xl border border-line bg-panel p-4">
        <select value={type} onChange={(event) => setType(event.target.value)} className="h-10 rounded-lg border border-line px-3 text-sm">
          <option value="discover">Discover</option>
          <option value="screenshot">Screenshot (desktop + mobile → R2)</option>
          <option value="inspect">Validate / inspect</option>
        </select>
        {type === "discover" ? (
          <select value={source} onChange={(event) => setSource(event.target.value)} className="h-10 rounded-lg border border-line px-3 text-sm">
            <option value="galleries">Design galleries</option>
            <option value="github">GitHub</option>
          </select>
        ) : null}
        <select
          value={categorySlug}
          onChange={(event) => setCategorySlug(event.target.value)}
          className="h-10 rounded-lg border border-line px-3 text-sm"
        >
          <option value="">All categories</option>
          {lookups.categories.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          value={frameworkSlug}
          onChange={(event) => setFrameworkSlug(event.target.value)}
          className="h-10 rounded-lg border border-line px-3 text-sm"
        >
          <option value="">All frameworks</option>
          {lookups.frameworks.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
        {type === "discover" ? (
          <input
            type="number"
            min={1}
            max={5000}
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
            className="h-10 w-24 rounded-lg border border-line px-3 text-sm"
            title="Stop after this many templates"
            placeholder="Limit"
          />
        ) : null}
        <button type="button" onClick={() => void start()} className="h-10 rounded-full bg-accent px-5 text-sm text-white">
          Start job
        </button>
      </div>

      <ul className="mt-8 space-y-3">
        {jobs.map((job) => (
          <li key={job.id} className="rounded-xl border border-line bg-panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">
                  {job.type} · {job.status}
                </p>
                <p className="mt-1 text-xs text-muted">{job.query}</p>
              </div>
              <div className="flex gap-2">
                {job.status === "running" ? (
                  <button type="button" className="text-sm underline" onClick={() => void patch(job.id, "paused")}>
                    Pause
                  </button>
                ) : null}
                {job.status === "paused" ? (
                  <button type="button" className="text-sm underline" onClick={() => void patch(job.id, "running")}>
                    Resume
                  </button>
                ) : null}
                {job.status === "running" || job.status === "paused" ? (
                  <button type="button" className="text-sm underline" onClick={() => void patch(job.id, "cancelled")}>
                    Stop
                  </button>
                ) : null}
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              found {job.progress?.found ?? 0} · inserted {job.progress?.inserted ?? 0} · updated{" "}
              {job.progress?.updated ?? 0} · skipped {job.progress?.skipped ?? 0} · errors {job.progress?.errors ?? 0}
            </p>
            {job.error ? <p className="mt-2 text-xs text-red-700">{job.error}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
