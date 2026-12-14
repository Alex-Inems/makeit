"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminNav, bottomNav } from "@/lib/admin/nav";
import { readJson } from "@/lib/http/json";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";
import { useAdminPwa } from "./pwa";
import { MakeitMark, SearchIcon, BellIcon, icons } from "./icons";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-background">{children}</div>}>
      <AdminShellInner>{children}</AdminShellInner>
    </Suspense>
  );
}

function AdminShellInner({ children }: { children: React.ReactNode }) {
  useAdminPwa();
  const pathname = usePathname();
  const [shopName, setShopName] = useState("Store");
  const [shopDomain, setShopDomain] = useState("");
  const [websiteHref, setWebsiteHref] = useState("/store");
  const [initials, setInitials] = useState("•");
  const [shops, setShops] = useState<Array<{ id: string; name: string; shop_domain: string }>>([]);
  const [switcher, setSwitcher] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{
    products: Array<{ id: string; title: string }>;
    orders: Array<{ id: string; name: string }>;
    customers: Array<{ id: string; email: string; first_name: string | null }>;
  } | null>(null);

  useEffect(() => {
    async function boot() {
      const shopFromUrl = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("shop") : null;
      if (shopFromUrl) {
        await fetch("/api/shop/shops", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: shopFromUrl }),
        }).catch(() => undefined);
        const url = new URL(window.location.href);
        url.searchParams.delete("shop");
        window.history.replaceState({}, "", url.pathname + url.search);
      }
      const json = await fetch("/api/shop/bootstrap")
        .then((res) => readJson(res, {} as Record<string, unknown>))
        .catch(() => ({} as Record<string, unknown>));
      const onboarding = json.onboarding as { needed?: boolean } | undefined;
      if (onboarding?.needed) {
        location.assign("/admin/setup");
        return;
      }
      const shop = json.shop as { name?: string; shop_domain?: string; primary_domain?: string } | undefined;
      if (shop?.name) setShopName(shop.name);
      if (shop?.shop_domain || shop?.primary_domain) {
        setShopDomain(storefrontHost(shop));
        setWebsiteHref(storefrontPath(shop));
      }
      const account = json.account as { first_name?: string | null; email?: string } | undefined;
      if (account?.first_name) setInitials(account.first_name.slice(0, 2).toUpperCase());
      else if (account?.email) setInitials(account.email.slice(0, 2).toUpperCase());
      const shopsJson = await fetch("/api/shop/shops")
        .then((res) => readJson(res, { shops: [] as Array<{ id: string; name: string; shop_domain: string }> }))
        .catch(() => ({ shops: [] as Array<{ id: string; name: string; shop_domain: string }> }));
      setShops(shopsJson.shops ?? []);
    }
    void boot();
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

  useEffect(() => {
    setSwitcher(false);
    setResults(null);
  }, [pathname]);

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-40 flex min-h-14 items-center gap-2 border-b border-line bg-topbar px-2 pt-[env(safe-area-inset-top,0px)] text-ink sm:gap-3 sm:px-3">
        <Link href="/admin" className="flex shrink-0 items-center gap-2 pr-1" aria-label="Home">
          <MakeitMark />
        </Link>
        <div className="relative min-w-0 flex-1 md:mx-auto md:max-w-[560px]">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            className="h-11 w-full rounded-full border border-line bg-[#f5f6f8] pr-3 pl-9 text-[16px] text-ink outline-none placeholder:text-muted focus:border-accent focus:bg-white md:h-9 md:text-[13px]"
          />
          {results ? (
            <div className="absolute mt-1.5 max-h-[70vh] w-full overflow-y-auto rounded-xl bg-white p-2 text-ink shadow-[0_8px_16px_-4px_rgba(26,26,26,.22)]">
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
        <InboxBell />
        <Link href={websiteHref} className="hidden min-h-11 items-center rounded-lg px-2 py-1 text-[12px] text-muted hover:bg-[#f5f6f8] hover:text-ink md:inline-flex">
          See shop
        </Link>
        <div className="relative">
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-[#f5f6f8] sm:px-2"
            aria-label="Account"
            onClick={() => setSwitcher((value) => !value)}
          >
            <span className="hidden sm:block">
              <span className="block max-w-[140px] truncate text-[13px] font-medium">{shopName}</span>
              <span className="block max-w-[140px] truncate text-[11px] text-muted">{shopDomain}</span>
            </span>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-semibold text-white">{initials}</span>
          </button>
          {switcher ? <StoreMenu shops={shops} websiteHref={websiteHref} onClose={() => setSwitcher(false)} /> : null}
        </div>
      </header>
      <div className="md:grid md:grid-cols-[200px_1fr]">
        <aside id="admin-nav" className="hidden overflow-y-auto bg-sidebar px-2 py-3 md:block md:min-h-[calc(100svh-56px)]">
          <NavList pathname={pathname} />
        </aside>
        <div className="px-3 py-4 pb-[calc(8rem+env(safe-area-inset-bottom,0px))] md:px-8 md:py-5 md:pb-5">{children}</div>
      </div>
      <nav
        className="fixed right-0 bottom-0 left-0 z-20 grid grid-cols-5 border-t border-line bg-panel pb-[env(safe-area-inset-bottom,0px)] md:hidden"
        aria-label="Primary"
      >
        {bottomNav.map((item) => {
          const active = isActive(pathname, item.href, Boolean(item.exact));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] leading-tight ${active ? "font-semibold text-ink" : "text-muted"}`}
            >
              <span className={item.label === "Orders" ? "scale-110" : undefined}>{icons[item.label]}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function isActive(pathname: string, href: string, exact = false) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ pathname }: { pathname: string }) {
  return (
    <nav className="space-y-0.5">
      {adminNav.map((item) => {
        const active = isActive(pathname, item.href, Boolean(item.exact));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 font-medium md:min-h-0 md:py-2 ${active ? "bg-white text-ink shadow-[0_1px_0_rgba(26,26,26,.07)]" : "text-[#4a4a4a] hover:text-ink"}`}
          >
            {icons[item.label]}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function StoreMenu({
  shops,
  websiteHref,
  onClose,
}: {
  shops: Array<{ id: string; name: string; shop_domain: string }>;
  websiteHref: string;
  onClose: () => void;
}) {
  return (
    <div className="absolute right-0 mt-1 w-[min(16rem,calc(100vw-1.5rem))] rounded-xl bg-white p-1 text-ink shadow-[0_8px_16px_-4px_rgba(26,26,26,.22)]">
      {shops.map((shop) => (
        <button
          key={shop.id}
          type="button"
          className="block min-h-11 w-full rounded-lg px-3 py-2 text-left hover:bg-[#f1f1f1]"
          onClick={() => {
            onClose();
            void fetch("/api/shop/shops", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: shop.id }),
            }).then(() => window.location.assign("/admin"));
          }}
        >
          <span className="block text-[13px] font-medium">{shop.name}</span>
          <span className="block text-[11px] text-muted">{storefrontHost(shop)}</span>
        </button>
      ))}
      {websiteHref ? (
        <a href={websiteHref} className="mt-1 block min-h-11 rounded-lg px-3 py-2 text-[15px] hover:bg-[#f1f1f1] md:text-[13px]">
          See shop
        </a>
      ) : null}
      <Link href="/stores" className="block min-h-11 rounded-lg px-3 py-2 text-[15px] hover:bg-[#f1f1f1] md:text-[13px]">
        All stores
      </Link>
      <Link href="/stores/new" className="block min-h-11 rounded-lg px-3 py-2 text-[15px] hover:bg-[#f1f1f1] md:text-[13px]">
        Add store
      </Link>
      <button
        type="button"
        className="block min-h-11 w-full rounded-lg px-3 py-2 text-left text-[15px] hover:bg-[#f1f1f1] md:text-[13px]"
        onClick={() => {
          void fetch("/api/auth/logout", { method: "POST" }).then(() => window.location.assign("/admin/login"));
        }}
      >
        Log out
      </button>
    </div>
  );
}

function InboxBell() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Array<{ id: string; title: string; body: string; created_at: string; read: boolean; order_id?: string | null }>>([]);

  async function load() {
    const json = await fetch("/api/shop/notifications").then((res) =>
      readJson(res, { inbox: [] as typeof items, unread: 0 }),
    );
    setItems(json.inbox ?? []);
    setUnread(json.unread ?? 0);
  }

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 20000);
    return () => window.clearInterval(id);
  }, []);

  async function mark(id?: string) {
    const json = await fetch("/api/shop/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : { all: true }),
    }).then((res) => readJson(res, { inbox: items, unread: 0 }));
    setItems(json.inbox ?? []);
    setUnread(json.unread ?? 0);
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="relative grid h-11 w-11 place-items-center rounded-lg text-ink hover:bg-[#f5f6f8]"
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void load();
        }}
      >
        <BellIcon />
        {unread > 0 ? (
          <span className="absolute top-1.5 right-1.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-50 mt-1.5 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl bg-white text-ink shadow-[0_8px_16px_-4px_rgba(26,26,26,.22)]">
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <p className="text-[13px] font-semibold">Notifications</p>
            {unread ? (
              <button type="button" className="text-[12px] text-accent" onClick={() => void mark()}>
                Mark all read
              </button>
            ) : null}
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-3 py-8 text-center text-[13px] text-muted">New orders will show here.</p>
            ) : (
              items.slice(0, 12).map((item) => (
                <Link
                  key={item.id}
                  href={item.order_id ? `/admin/orders/${item.order_id}` : "/admin/settings/notifications"}
                  className={`block border-t border-line px-3 py-2.5 ${item.read ? "" : "bg-[#fff8ee]"}`}
                  onClick={() => {
                    setOpen(false);
                    if (!item.read) void mark(item.id);
                  }}
                >
                  <p className="text-[13px] font-medium">{item.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] text-muted">{item.body}</p>
                </Link>
              ))
            )}
          </div>
          <Link href="/admin/settings/notifications" className="block min-h-11 border-t border-line px-3 py-2.5 text-[15px] text-accent md:text-[13px]" onClick={() => setOpen(false)}>
            Alerts
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function SearchGroup({ label, items }: { label: string; items: Array<{ href: string; label: string }> }) {
  if (!items.length) return null;
  return (
    <div className="mb-1">
      <p className="px-2 py-1 text-[11px] font-medium tracking-wide text-muted uppercase">{label}</p>
      {items.map((item) => (
        <Link key={item.href} href={item.href} className="block min-h-11 rounded-lg px-2 py-2 hover:bg-[#f1f1f1]">
          {item.label}
        </Link>
      ))}
    </div>
  );
}
