"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { unitProfit } from "@/lib/shop/profit";
import { readDashBoot } from "@/lib/admin/dash-boot";

type ProductRow = {
  id: string;
  title: string;
  status?: string;
  product_type?: string;
  product_media?: Array<{ src?: string; position?: number }>;
  product_variants?: Array<{ price?: number; cost?: number | null }>;
};

const TYPE_LOOK: Record<string, { bg: string; fg: string; mark: string }> = {
  "Digital Product": { bg: "#f4ebff", fg: "#6941c6", mark: "⬇" },
  "Ticket & Masterclass": { bg: "#fff1e8", fg: "#c4320a", mark: "🎟" },
  Service: { bg: "#e6f7f4", fg: "#0f766e", mark: "✦" },
  Subscription: { bg: "#eef4ff", fg: "#3538cd", mark: "↻" },
  "Physical Product": { bg: "#ecfdf3", fg: "#027a48", mark: "▣" },
  Bookings: { bg: "#eff8ff", fg: "#175cd3", mark: "◷" },
  Bundle: { bg: "#fdf2fa", fg: "#c11574", mark: "▦" },
  "Course (Hosted on Yangaa)": { bg: "#fffaeb", fg: "#b54708", mark: "▶" },
  "Stream online only video/audio": { bg: "#fef3f2", fg: "#b42318", mark: "◉" },
  "Flexible Subscription": { bg: "#f4f3ff", fg: "#5925dc", mark: "¤" },
  Community: { bg: "#f0f9ff", fg: "#026aa2", mark: "☺" },
  "Membership Course (Hosted on Yangaa) [BETA]": { bg: "#fdf4ff", fg: "#9e165f", mark: "★" },
};

function look(type?: string) {
  return TYPE_LOOK[type || ""] || { bg: "#f2f4f7", fg: "#344054", mark: "•" };
}

export default function ProductsPage() {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [tab, setTab] = useState<"live" | "draft">("live");
  const [q, setQ] = useState("");
  const [added, setAdded] = useState(false);

  useLayoutEffect(() => {
    const cached = readDashBoot();
    if (Array.isArray(cached?.products?.rows)) setRows(cached.products.rows as ProductRow[]);
  }, []);

  useEffect(() => {
    setAdded(new URLSearchParams(window.location.search).get("added") === "1");
    void fetch("/api/shop/products", { credentials: "same-origin", cache: "no-store" })
      .then((res) => res.json())
      .then((json) => setRows(Array.isArray(json.rows) ? json.rows : []))
      .catch(() => undefined);
  }, []);

  const live = rows.filter((row) => row.status === "active").length;
  const draft = rows.length - live;
  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((row) => {
      if (tab === "live" ? row.status !== "active" : row.status === "active") return false;
      if (!query) return true;
      return [row.title, row.product_type, row.status].some((value) => String(value || "").toLowerCase().includes(query));
    });
  }, [q, rows, tab]);

  return (
    <div>
      {added ? <p className="mb-3 rounded-xl bg-[#ecfdf3] px-3 py-2 text-[14px] text-[#027a48]">Saved. It is in your shop.</p> : null}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">All Products</h1>
        <Link href="/dashboard/products/new" className="inline-flex h-11 items-center justify-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white">
          + Add Product
        </Link>
      </div>

      <div className="mb-4 grid overflow-hidden rounded-2xl border border-[#ece7f2] bg-white sm:grid-cols-2">
        {[
          { id: "live" as const, label: "Live products", value: live, color: "#027a48", wash: "#ecfdf3" },
          { id: "draft" as const, label: "Draft products", value: draft, color: "#b54708", wash: "#fffaeb" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex items-center gap-3 px-5 py-4 text-left ${tab === item.id ? "shadow-[inset_0_-3px_0_#ff751f]" : ""}`}
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl text-[18px] font-bold" style={{ background: item.wash, color: item.color }}>
              {item.value}
            </span>
            <span>
              <span className="block text-[14px] text-[#667085]">{item.label}</span>
              <span className="block text-[22px] font-semibold" style={{ color: item.color }}>
                {item.value}
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="relative mb-4">
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search products..."
          aria-label="Search products"
          className="h-12 w-full rounded-xl border border-[#ece7f2] bg-white px-4 text-[16px] outline-none focus:border-[#ff751f]"
        />
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-16 text-center text-[15px] text-[#667085]">
          No products match these filters.
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((row) => {
            const tone = look(row.product_type);
            const photo = [...(row.product_media || [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0]?.src;
            const price = row.product_variants?.[0]?.price;
            const cost = row.product_variants?.[0]?.cost;
            const physical = row.product_type === "Physical Product";
            const profit =
              physical && typeof price === "number" && typeof cost === "number" ? unitProfit(price, cost).profit : null;
            const liveRow = row.status === "active";
            return (
              <li key={row.id}>
                <Link href={`/dashboard/products/${row.id}`} className="flex items-center gap-3 rounded-2xl border border-[#ece7f2] bg-white p-3 hover:border-[#ff751f]">
                  {photo ? (
                    <img src={photo} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl text-[22px] font-bold" style={{ background: tone.bg, color: tone.fg }}>
                      {tone.mark}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-semibold text-[#1d2433]">{row.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="rounded-full px-2 py-0.5 text-[12px] font-semibold" style={{ background: tone.bg, color: tone.fg }}>
                        {row.product_type || "Product"}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${liveRow ? "bg-[#ecfdf3] text-[#027a48]" : "bg-[#fffaeb] text-[#b54708]"}`}>
                        {liveRow ? "Live" : "Draft"}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[15px] font-semibold text-[#1d2433]">{typeof price === "number" ? formatMoney(price) : ""}</span>
                    {profit !== null ? <span className="mt-0.5 block text-[12px] text-[#667085]">Profit {formatMoney(profit)}</span> : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[14px] text-[#667085]">{visible.length} Results</p>
    </div>
  );
}
