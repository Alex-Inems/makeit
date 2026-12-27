"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { formatMoney } from "@/lib/shop/money";
import { SearchIcon } from "./icons";

export type SelarColumn = {
  key: string;
  label: string;
  type?: "text" | "money" | "date" | "badge" | "count";
};

function get(row: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], row);
}

function cell(row: Record<string, unknown>, col: SelarColumn) {
  const raw = get(row, col.key);
  if (col.type === "money" && typeof raw === "number") return formatMoney(raw);
  if (col.type === "date" && raw) return new Date(String(raw)).toLocaleDateString();
  if (col.type === "count" && Array.isArray(raw)) return String(raw.length);
  if (raw == null || raw === "") return "—";
  return String(raw);
}

/** Selar-style list page: title, optional stats, search toolbar, empty table copy. */
export function SelarIndex({
  title,
  description,
  createHref,
  createLabel,
  endpoint,
  resource,
  columns,
  rowHref,
  searchPlaceholder = "Search...",
  emptyText,
  stats,
  match,
  toolbar = true,
  titleCount,
  extraActions,
}: {
  title: string;
  description?: string;
  createHref?: string;
  createLabel?: string;
  endpoint?: string;
  resource?: string;
  columns: SelarColumn[];
  rowHref?: (row: Record<string, unknown>) => string;
  searchPlaceholder?: string;
  emptyText: string;
  stats?: Array<{ label: string; value: number | string; active?: boolean; onClick?: () => void }>;
  match?: (row: Record<string, unknown>) => boolean;
  toolbar?: boolean;
  titleCount?: number;
  extraActions?: ReactNode;
}) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const url = useMemo(() => {
    if (endpoint) return q ? `${endpoint}${endpoint.includes("?") ? "&" : "?"}q=${encodeURIComponent(q)}` : endpoint;
    const params = new URLSearchParams({ type: resource || "" });
    if (q) params.set("q", q);
    return `/api/shop/resources?${params.toString()}`;
  }, [endpoint, resource, q]);

  useEffect(() => {
    let cancelled = false;
    void fetch(url)
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401 || json.error === "Unauthorized") {
          window.location.replace("/dashboard/signup");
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

  const visible = rows.filter((row) => (match ? match(row) : true));

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-[28px] font-semibold tracking-tight text-[#1d2433]">
            {title}
            {typeof titleCount === "number" ? <span className="text-[22px] font-semibold text-[#667085]">{titleCount}</span> : null}
            <StarIcon />
          </h1>
          {description ? <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#667085]">{description}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {extraActions}
          {createHref && createLabel ? (
            <Link
              href={createHref}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white hover:bg-[#e86816]"
            >
              + {createLabel}
            </Link>
          ) : null}
        </div>
      </div>

      {stats?.length ? (
        <div className={`mb-4 grid overflow-hidden rounded-2xl border border-[#ece7f2] bg-white ${stats.length > 2 ? "sm:grid-cols-4" : "sm:grid-cols-2"}`}>
          {stats.map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={stat.onClick}
              className={`border-[#ece7f2] px-5 py-4 text-left sm:border-r sm:last:border-r-0 ${stat.active ? "shadow-[inset_0_-2px_0_#ff751f]" : ""}`}
            >
              <span className="block text-[14px] text-[#667085]">{stat.label}</span>
              <span className="mt-2 block text-[28px] font-semibold text-[#1d2433]">{stat.value}</span>
            </button>
          ))}
        </div>
      ) : null}

      {toolbar ? (
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#98a2b3]" />
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={searchPlaceholder}
              className="h-11 w-full rounded-xl border border-[#ece7f2] bg-white pr-3 pl-9 text-[15px] outline-none placeholder:text-[#98a2b3] focus:border-[#ff751f]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ToolbarChip>Filters</ToolbarChip>
            <ToolbarChip>Export</ToolbarChip>
            <ToolbarChip>Sort by</ToolbarChip>
          </div>
        </div>
      ) : (
        <div className="relative mb-3">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#98a2b3]" />
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-11 w-full rounded-xl border border-[#ece7f2] bg-white pr-3 pl-9 text-[15px] outline-none placeholder:text-[#98a2b3] focus:border-[#ff751f]"
          />
        </div>
      )}

      {error && error !== "Unauthorized" ? <p className="mb-3 text-[13px] text-danger">{error}</p> : null}

      <div className="overflow-hidden rounded-2xl border border-[#ece7f2] bg-white">
        {visible.length === 0 ? (
          <p className="px-4 py-16 text-center text-[15px] text-[#667085]">{emptyText}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#ece7f2] text-[13px] text-[#667085]">
                  {columns.map((col) => (
                    <th key={col.key} className="px-4 py-3 font-medium">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => {
                  const href = rowHref?.(row);
                  return (
                    <tr key={String(row.id)} className="border-t border-[#f2f4f7] hover:bg-[#faf8fb]">
                      {columns.map((col, index) => {
                        const content = cell(row, col);
                        const inner: ReactNode =
                          href && index === 0 ? (
                            <Link href={href} className="font-medium text-[#1d2433] hover:text-[#ff751f]">
                              {content}
                            </Link>
                          ) : (
                            content
                          );
                        return (
                          <td key={col.key} className="px-4 py-3">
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
        )}
      </div>
      <p className="mt-3 text-[14px] text-[#667085]">{visible.length} Results</p>
    </div>
  );
}

function ToolbarChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-11 items-center rounded-xl border border-[#ece7f2] bg-white px-3 text-[14px] font-medium text-[#344054]">
      {children}
    </span>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 256 256" className="h-5 w-5 fill-[#98a2b3]" aria-hidden>
      <path d="M239.18,97.26A16.38,16.38,0,0,0,224.92,86l-59-4.76L143.14,26.15a16.36,16.36,0,0,0-30.27,0L90.11,81.23,31.08,86a16.46,16.46,0,0,0-9.37,28.86l45,38.83L53,211.75a16.38,16.38,0,0,0,24.5,17.82L128,198.49l50.53,31.08A16.4,16.4,0,0,0,203,211.75l-13.76-58.07,45-38.83A16.43,16.43,0,0,0,239.18,97.26Zm-15.34,5.47-48.7,42a8,8,0,0,0-2.56,7.91l14.88,62.8a.37.37,0,0,1-.17.48c-.18.14-.23.11-.38,0l-54.72-33.65a8,8,0,0,0-8.38,0L69.09,215.94c-.15.09-.19.12-.38,0a.37.37,0,0,1-.17-.48l14.88-62.8a8,8,0,0,0-2.56-7.91l-48.7-42c-.12-.1-.23-.19-.13-.5s.18-.27.33-.29l63.92-5.16A8,8,0,0,0,103,91.86l24.62-59.61c.08-.17.11-.25.35-.25s.27.08.35.25L153,91.86a8,8,0,0,0,6.75,4.92l63.92,5.16c.15,0,.24,0,.33.29S224,102.63,223.84,102.73Z" />
    </svg>
  );
}
