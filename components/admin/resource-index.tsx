"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { formatMoney } from "@/lib/shop/money";
import { imageFor, productImages } from "@/lib/shop/media";
import { SearchIcon } from "./icons";
import { Badge, Button, Card, EmptyState, PageHeader, statusTone } from "./ui";

export type Column = {
  key: string;
  label: string;
  type?: "text" | "money" | "date" | "badge" | "count";
};

function get(row: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], row);
}

export function ResourceIndex({
  title,
  subtitle,
  createHref,
  createLabel = "Create",
  endpoint,
  resource,
  columns,
  rowHref,
  emptyTitle,
  emptyDescription,
  tabs,
}: {
  title: string;
  subtitle?: string;
  createHref?: string;
  createLabel?: string;
  endpoint?: string;
  resource?: string;
  columns: Column[];
  rowHref?: (row: Record<string, unknown>) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  tabs?: string[];
}) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState("All");
  const url = useMemo(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (endpoint) return q ? `${endpoint}${endpoint.includes("?") ? "&" : "?"}${params}` : endpoint;
    params.set("type", resource || "");
    return `/api/shop/resources?${params.toString()}`;
  }, [endpoint, resource, q]);

  useEffect(() => {
    let cancelled = false;
    void fetch(url)
      .then(async (res) => {
        const json = await res.json();
        if (!cancelled) {
          setRows(json.rows ?? []);
          setError(json.error || "");
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load");
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  const filters = tabs ?? ["All"];
  const visible = rows.filter((row) => {
    if (tab === "All") return true;
    return String(row.status ?? row.financial_status ?? row.fulfillment_status ?? "").toLowerCase() === tab.toLowerCase();
  });

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        primary={createHref ? <Button href={createHref}>{createLabel}</Button> : null}
      />
      {error ? <p className="mb-3 text-[13px] text-danger">{error}</p> : null}
      <Card>
        <div className="flex flex-wrap items-center gap-1 border-b border-line px-3 py-2">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`rounded-lg px-2.5 py-1 text-[13px] ${tab === item ? "bg-[#e3e3e3] font-medium" : "text-muted hover:bg-[#f1f1f1]"}`}
            >
              {item}
            </button>
          ))}
          <div className="relative ml-auto w-full max-w-[220px]">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a8a8a]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search"
              className="p-input pl-7"
            />
          </div>
        </div>
        {visible.length === 0 ? (
          <EmptyState
            title={emptyTitle || `No ${title.toLowerCase()} yet`}
            description={emptyDescription || "Create one to see it listed here."}
            action={createHref ? <Button href={createHref}>{createLabel}</Button> : null}
          />
        ) : (
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="bg-[#f7f7f7] text-[12px] text-muted">
                <th className="w-10 px-3 py-2 font-medium">
                  <input type="checkbox" className="h-4 w-4 rounded border-[#8a8a8a]" />
                </th>
                {columns.map((col) => (
                  <th key={col.key} className="px-3 py-2 font-medium">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const href = rowHref?.(row);
                const handle = String(row.handle ?? "");
                return (
                  <tr key={String(row.id)} className="border-t border-line hover:bg-[#f7f7f7]">
                    <td className="px-3 py-2">
                      <input type="checkbox" className="h-4 w-4 rounded border-[#8a8a8a]" />
                    </td>
                    {columns.map((col, index) => {
                      const raw = get(row, col.key);
                      let content: ReactNode = raw == null ? "—" : String(raw);
                      if (col.type === "money" && typeof raw === "number") content = formatMoney(raw);
                      if (col.type === "date" && raw) content = new Date(String(raw)).toLocaleString();
                      if (col.type === "badge" && raw) content = <Badge tone={statusTone(String(raw))}>{String(raw)}</Badge>;
                      if (col.type === "count" && Array.isArray(raw)) content = String(raw.length);
                      const first = href && index === 0;
                      const inner = first ? (
                        <Link href={href} className="flex items-center gap-3 font-medium text-accent">
                          {handle && productImages[handle] ? (
                            <img src={imageFor(handle)} alt="" className="h-10 w-10 rounded-md object-cover bg-[#f1f1f1]" />
                          ) : null}
                          {content}
                        </Link>
                      ) : (
                        content
                      );
                      return (
                        <td key={col.key} className="px-3 py-2.5">
                          {inner}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
