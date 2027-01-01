"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { formatMoney } from "@/lib/shop/money";
import { imageFor, productImages } from "@/lib/shop/media";
import { prettyStatus } from "@/lib/admin/labels";
import { readDashBoot } from "@/lib/admin/dash-boot";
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
  match,
  searchPlaceholder = "Search:",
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
  tabs?: Array<string | { id: string; label: string }>;
  match?: (row: Record<string, unknown>) => boolean;
  searchPlaceholder?: string;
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

  useLayoutEffect(() => {
    if (q || resource !== "products") return;
    const cached = readDashBoot()?.products?.rows;
    if (Array.isArray(cached) && cached.length) setRows(cached as Record<string, unknown>[]);
  }, [q, resource]);

  useEffect(() => {
    let cancelled = false;
    void fetch(url)
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401 || json.error === "Unauthorized") {
          window.location.replace("/dashboard/login");
          return;
        }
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
    if (match && !match(row)) return false;
    if (tab === "All" || tab === "all") return true;
    const status = String(row.status ?? "").toLowerCase();
    const pay = String(row.financial_status ?? "").toLowerCase();
    const fulfill = String(row.fulfillment_status ?? "").toLowerCase();
    const needle = tab.toLowerCase();
    // "To pack" is only for paid orders waiting to ship.
    if (needle === "unfulfilled") return pay === "paid" && fulfill === "unfulfilled";
    return status === needle || pay === needle || fulfill === needle;
  });

  function tabId(item: string | { id: string; label: string }) {
    return typeof item === "string" ? item : item.id;
  }

  function tabLabel(item: string | { id: string; label: string }) {
    return typeof item === "string" ? item : item.label;
  }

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
      {error && error !== "Unauthorized" ? <p className="mb-3 text-[13px] text-danger">{error}</p> : null}
      <Card>
        <div className="flex flex-col gap-2 border-b border-line px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
          {filters.length > 1 ? (
          <div className="-mx-1 flex gap-1 overflow-x-auto pb-1">
            {filters.map((item) => {
              const id = tabId(item);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`min-h-11 shrink-0 rounded-lg px-3 py-1 text-[13px] ${tab === id ? "bg-[#e3e3e3] font-medium" : "text-muted hover:bg-[#f1f1f1]"}`}
                >
                  {tabLabel(item)}
                </button>
              );
            })}
          </div>
          ) : null}
          <div className="relative w-full sm:ml-auto sm:max-w-[220px]">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a8a8a]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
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
                const showThumb = columns[0]?.key === "title";
                const price = priceLabel(row);
                const money = typeof row.total_price === "number" ? formatMoney(row.total_price) : "";
                const isOrder = Boolean(row.financial_status || row.fulfillment_status) && !showThumb;
                const orderPaid = String(row.financial_status ?? "").toLowerCase() === "paid";
                return (
                  <li key={String(row.id)}>
                    <Link
                      href={href}
                      className={`flex items-center gap-3 px-3 py-2.5 ${isOrder ? "min-h-[64px]" : "min-h-[64px]"}`}
                    >
                      {showThumb ? (
                        src ? (
                          <img src={src} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover bg-[#f1f1f1]" />
                        ) : (
                          <span className="h-12 w-12 shrink-0 rounded-md bg-[#f1f1f1]" />
                        )
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0 truncate text-[15px] font-medium leading-tight">
                            {String(row.title ?? row.name ?? row.host ?? "Untitled")}
                          </span>
                          {money ? <span className="shrink-0 text-[15px] font-semibold text-ink">{money}</span> : null}
                          {price && !money ? <span className="shrink-0 text-[14px] font-medium text-ink">{price}</span> : null}
                        </span>
                        {row.email && !isOrder ? (
                          <span className="mt-0.5 block truncate text-[12px] text-muted">{String(row.email)}</span>
                        ) : null}
                        {isOrder ? (
                          <span className="mt-1 flex flex-wrap items-center gap-1.5">
                            {row.email ? (
                              <span className="max-w-[55%] truncate text-[12px] text-muted">{String(row.email)}</span>
                            ) : null}
                            {row.financial_status ? (
                              <Badge tone={statusTone(String(row.financial_status))}>{prettyStatus(String(row.financial_status))}</Badge>
                            ) : null}
                            {orderPaid && row.fulfillment_status ? (
                              <Badge tone={statusTone(String(row.fulfillment_status))}>{prettyStatus(String(row.fulfillment_status))}</Badge>
                            ) : null}
                          </span>
                        ) : (
                          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
                            {row.status ? <Badge tone={statusTone(String(row.status))}>{prettyStatus(String(row.status))}</Badge> : null}
                          </span>
                        )}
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
                    {columns.map((col, index) => {
                      const raw = get(row, col.key);
                      const orderPaid = String(row.financial_status ?? "").toLowerCase() === "paid";
                      let content: ReactNode = raw == null ? "—" : String(raw);
                      if (col.type === "money" && typeof raw === "number") content = formatMoney(raw);
                      if (col.type === "date" && raw) content = new Date(String(raw)).toLocaleString();
                      if (col.type === "badge" && raw) {
                        // Packing tags only after payment.
                        if (col.key === "fulfillment_status" && !orderPaid) {
                          content = "—";
                        } else {
                          content = <Badge tone={statusTone(String(raw))}>{prettyStatus(String(raw))}</Badge>;
                        }
                      }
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
