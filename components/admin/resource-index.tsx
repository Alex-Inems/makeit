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

  function thumb(row: Record<string, unknown>) {
    const media = row.product_media;
    if (Array.isArray(media)) {
      const first = [...media]
        .filter((item): item is { src?: string; position?: number } => Boolean(item) && typeof item === "object")
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0];
      if (first?.src) return first.src;
    }
    const handle = String(row.handle ?? "");
    return handle && productImages[handle] ? imageFor(handle) : "";
  }

  function priceLabel(row: Record<string, unknown>) {
    const variants = row.product_variants;
    if (Array.isArray(variants) && variants[0] && typeof variants[0] === "object") {
      const price = (variants[0] as { price?: number }).price;
      if (typeof price === "number") return formatMoney(price);
    }
    return "";
  }

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        primary={createHref ? <Button href={createHref}>{createLabel}</Button> : null}
      />
      {error ? <p className="mb-3 text-[13px] text-danger">{error}</p> : null}
      <Card>
        <div className="flex flex-col gap-2 border-b border-line px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="-mx-1 flex gap-1 overflow-x-auto pb-1">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`min-h-11 shrink-0 rounded-lg px-3 py-1 text-[13px] ${tab === item ? "bg-[#e3e3e3] font-medium" : "text-muted hover:bg-[#f1f1f1]"}`}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:ml-auto sm:max-w-[220px]">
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
          <>
            <ul className="divide-y divide-line md:hidden">
              {visible.map((row) => {
                const href = rowHref?.(row) || "#";
                const src = thumb(row);
                const price = priceLabel(row);
                return (
                  <li key={String(row.id)}>
                    <Link href={href} className="flex min-h-[72px] items-center gap-3 px-3 py-3">
                      {src ? (
                        <img src={src} alt="" className="h-14 w-14 shrink-0 rounded-md object-cover bg-[#f1f1f1]" />
                      ) : (
                        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-md bg-[#f1f1f1] text-[11px] text-muted">No image</span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{String(row.title ?? row.name ?? "Untitled")}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                          {row.status ? <Badge tone={statusTone(String(row.status))}>{String(row.status)}</Badge> : null}
                          {price ? <span>{price}</span> : null}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="admin-table-wrap hidden md:block">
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
                const src = thumb(row);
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
                          {src ? (
                            <img src={src} alt="" className="h-10 w-10 rounded-md object-cover bg-[#f1f1f1]" />
                          ) : (
                            <span className="grid h-10 w-10 place-items-center rounded-md bg-[#f1f1f1] text-[10px] text-muted">—</span>
                          )}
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
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
