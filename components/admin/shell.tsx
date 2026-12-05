"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminNav } from "@/lib/admin/nav";
import { displayDomain } from "@/lib/brand";
import { readJson } from "@/lib/http/json";
import { storefrontPath } from "@/lib/shop/url";
import { MakeitMark, Chevron, SearchIcon, icons } from "./icons";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-background">{children}</div>}>
      <AdminShellInner>{children}</AdminShellInner>
    </Suspense>
  );
}

function AdminShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [shopName, setShopName] = useState("Store");
  const [shopDomain, setShopDomain] = useState("");
  const [websiteHref, setWebsiteHref] = useState("/store");
  const [initials, setInitials] = useState("•");
  const [shops, setShops] = useState<Array<{ id: string; name: string; myshopify_domain: string }>>([]);
  const [switcher, setSwitcher] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{
    products: Array<{ id: string; title: string }>;
    orders: Array<{ id: string; name: string }>;
    customers: Array<{ id: string; email: string; first_name: string | null }>;
  } | null>(null);
  const [open, setOpen] = useState<string | null>("Products");

  useEffect(() => {
    void fetch("/api/shop/bootstrap")
      .then((res) => readJson(res, {} as Record<string, unknown>))
      .then((json) => {
        const shop = json.shop as { name?: string; myshopify_domain?: string; primary_domain?: string } | undefined;
        if (shop?.name) setShopName(shop.name);
        if (shop?.myshopify_domain || shop?.primary_domain) {
          setShopDomain(displayDomain(shop.primary_domain || shop.myshopify_domain));
          setWebsiteHref(storefrontPath(shop));
        }
        const account = json.account as { first_name?: string | null; email?: string } | undefined;
        if (account?.first_name) setInitials(account.first_name.slice(0, 2).toUpperCase());
        else if (account?.email) setInitials(account.email.slice(0, 2).toUpperCase());
      })
      .catch(() => undefined);
    void fetch("/api/shop/shops")
      .then((res) => readJson(res, { shops: [] as Array<{ id: string; name: string; myshopify_domain: string }> }))
      .then((json) => setShops(json.shops ?? []));
  }, []);

  useEffect(() => {
    if (!q.trim()) {
      setResults(null);
      return;
    }
    const id = window.setTimeout(() => {
      void fetch(`/api/shop/search?q=${encodeURIComponent(q)}`)
        .then((res) => readJson(res, { products: [], orders: [], customers: [] }))
        .then(setResults);
    }, 200);
    return () => window.clearTimeout(id);
  }, [q]);

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-topbar px-3 text-white">
        <Link href="/admin" className="flex items-center gap-2 pr-1">
          <MakeitMark />
        </Link>
        <div className="relative mx-auto w-full max-w-[560px]">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/45" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            className="h-8 w-full rounded-lg bg-[#303030] pr-12 pl-9 text-[13px] text-white outline-none placeholder:text-white/45 focus:bg-[#3d3d3d]"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-white/15 px-1.5 text-[10px] text-white/40">
            Ctrl K
          </kbd>
          {results ? (
            <div className="absolute mt-1.5 w-full rounded-xl bg-white p-2 text-ink shadow-[0_8px_16px_-4px_rgba(26,26,26,.22)]">
              <SearchGroup label="Products" items={results.products.map((p) => ({ href: `/admin/products/${p.id}`, label: p.title }))} />
              <SearchGroup label="Orders" items={results.orders.map((o) => ({ href: `/admin/orders/${o.id}`, label: o.name }))} />
              <SearchGroup
                label="Customers"
                items={results.customers.map((c) => ({
                  href: `/admin/customers/${c.id}`,
                  label: `${c.first_name ?? ""} ${c.email}`.trim(),
                }))}
              />
            </div>
          ) : null}
        </div>
        <div className="relative hidden sm:block">
          <button type="button" onClick={() => setSwitcher((v) => !v)} className="flex items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-white/8">
            <span>
              <span className="block text-[13px] font-medium">{shopName}</span>
              <span className="block text-[11px] text-white/50">{shopDomain || "Select a store"}</span>
            </span>
            <Chevron open={switcher} />
          </button>
          {switcher ? (
            <div className="absolute right-0 mt-1 w-64 rounded-xl bg-white p-1 text-ink shadow-[0_8px_16px_-4px_rgba(26,26,26,.22)]">
              {shops.map((shop) => (
                <button
                  key={shop.id}
                  type="button"
                  className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[#f1f1f1]"
                  onClick={() => {
                    void fetch("/api/shop/shops", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: shop.id }),
                    }).then(() => window.location.assign("/admin"));
                  }}
                >
                  <span className="block text-[13px] font-medium">{shop.name}</span>
                  <span className="block text-[11px] text-muted">{displayDomain(shop.myshopify_domain)}</span>
                </button>
              ))}
              <Link href="/stores" className="mt-1 block rounded-lg px-3 py-2 text-[13px] hover:bg-[#f1f1f1]">
                All stores
              </Link>
              <Link href="/stores/new" className="block rounded-lg px-3 py-2 text-[13px] hover:bg-[#f1f1f1]">
                Add store
              </Link>
              <button
                type="button"
                className="block w-full rounded-lg px-3 py-2 text-left text-[13px] hover:bg-[#f1f1f1]"
                onClick={() => {
                  void fetch("/api/auth/logout", { method: "POST" }).then(() => window.location.assign("/admin/login"));
                }}
              >
                Log out
              </button>
            </div>
          ) : null}
        </div>
        <Link href={websiteHref} className="hidden rounded-lg px-2 py-1 text-[12px] text-white/70 hover:bg-white/8 hover:text-white md:block">
          View store
        </Link>
        <span className="grid h-7 w-7 place-items-center rounded-full bg-gold text-[11px] font-semibold text-[#fffdf8]">{initials}</span>
      </header>
      <div className="grid md:grid-cols-[220px_1fr]">
        <aside className="bg-sidebar px-2 py-3 md:min-h-[calc(100svh-56px)]">
          <nav className="space-y-0.5">
            {adminNav.map((item) => {
              const childActive = item.children?.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`));
              const active = pathname === item.href || childActive || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
              const expanded = open === item.label || Boolean(childActive);
              return (
                <div key={item.label}>
                  <div
                    className={`flex items-center rounded-lg ${active && !item.children ? "bg-white shadow-[0_1px_0_rgba(26,26,26,.07)]" : ""} ${active && item.children ? "bg-white/70" : ""}`}
                  >
                    <Link
                      href={item.href}
                      className={`flex flex-1 items-center gap-2 px-2 py-1.5 font-medium ${active ? "text-ink" : "text-[#4a4a4a] hover:text-ink"}`}
                    >
                      {icons[item.label]}
                      {item.label}
                    </Link>
                    {item.children ? (
                      <button
                        type="button"
                        className="px-2 py-1.5 text-[#8a8a8a]"
                        onClick={() => setOpen(expanded ? null : item.label)}
                      >
                        <Chevron open={expanded} />
                      </button>
                    ) : null}
                  </div>
                  {item.children && expanded ? (
                    <div className="mb-1 ml-[26px] mt-0.5 space-y-0.5">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          className={`block rounded-lg px-2 py-1 ${pathname === child.href ? "bg-white font-medium shadow-[0_1px_0_rgba(26,26,26,.07)]" : "text-[#616161] hover:text-ink"}`}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>
          <div className="mt-4 border-t border-[#d4d4d4] pt-3">
            <Link
              href="/admin/settings"
              className={`flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium ${pathname.startsWith("/admin/settings") ? "bg-white shadow-[0_1px_0_rgba(26,26,26,.07)]" : "text-[#4a4a4a]"}`}
            >
              {icons.Settings}
              Settings
            </Link>
            <p className="mt-3 px-2 text-[11px] font-medium tracking-wide text-[#8a8a8a] uppercase">Channels</p>
            <Link href={websiteHref} className="mt-0.5 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[#4a4a4a] hover:text-ink">
              {icons.Website}
              Website
            </Link>
            <Link href="/admin/pos" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[#4a4a4a] hover:text-ink">
              {icons["In person"]}
              In person
            </Link>
          </div>
        </aside>
        <div className="px-5 py-5 md:px-8">{children}</div>
      </div>
    </div>
  );
}

function SearchGroup({ label, items }: { label: string; items: Array<{ href: string; label: string }> }) {
  if (!items.length) return null;
  return (
    <div className="mb-1">
      <p className="px-2 py-1 text-[11px] font-medium tracking-wide text-muted uppercase">{label}</p>
      {items.map((item) => (
        <Link key={item.href} href={item.href} className="block rounded-lg px-2 py-1.5 hover:bg-[#f1f1f1]">
          {item.label}
        </Link>
      ))}
    </div>
  );
}

