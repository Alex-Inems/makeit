"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminNav } from "@/lib/admin/nav";
import { readJson } from "@/lib/http/json";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";
import { MakeitMark, Chevron, SearchIcon, CloseIcon, MenuIcon, BellIcon, icons } from "./icons";

const bottomItems = [
  { href: "/admin", label: "Home" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/customers", label: "Customers" },
] as const;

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
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/bootstrap")
      .then((res) => readJson(res, {} as Record<string, unknown>))
      .then((json) => {
        const onboarding = json.onboarding as { needed?: boolean } | undefined;
        if (onboarding?.needed) {
          location.assign("/admin/setup");
          return;
        }
        const shop = json.shop as { name?: string; myshopify_domain?: string; primary_domain?: string } | undefined;
        if (shop?.name) setShopName(shop.name);
        if (shop?.myshopify_domain || shop?.primary_domain) {
          setShopDomain(storefrontHost(shop));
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

  useEffect(() => {
    setNavOpen(false);
    setSwitcher(false);
    setResults(null);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = navOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [navOpen]);

  const moreActive = !bottomItems.some((item) => isActive(pathname, item.href, item.href === "/admin"));

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 bg-topbar px-2 text-white sm:gap-3 sm:px-3">
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-lg hover:bg-white/8 md:hidden"
          aria-label={navOpen ? "Close menu" : "Open menu"}
          aria-expanded={navOpen}
          aria-controls="admin-nav"
          onClick={() => setNavOpen((value) => !value)}
        >
          {navOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
        <Link href="/admin" className="flex shrink-0 items-center gap-2 pr-1" aria-label="Home">
          <MakeitMark />
        </Link>
        <div className="relative min-w-0 flex-1 md:mx-auto md:max-w-[560px]">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/45" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            className="h-11 w-full rounded-lg bg-[#303030] pr-3 pl-9 text-[16px] text-white outline-none placeholder:text-white/45 focus:bg-[#3d3d3d] md:h-8 md:pr-12 md:text-[13px]"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-white/15 px-1.5 text-[10px] text-white/40 md:inline">
            Ctrl K
          </kbd>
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
        <div className="relative hidden sm:block">
          <button type="button" onClick={() => setSwitcher((v) => !v)} className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-white/8">
            <span>
              <span className="block max-w-[140px] truncate text-[13px] font-medium">{shopName}</span>
              <span className="block max-w-[140px] truncate text-[11px] text-white/50">{shopDomain || "Select a store"}</span>
            </span>
            <Chevron open={switcher} />
          </button>
          {switcher ? (
            <StoreMenu shops={shops} onClose={() => setSwitcher(false)} />
          ) : null}
        </div>
        <Link href={websiteHref} className="hidden min-h-11 items-center rounded-lg px-2 py-1 text-[12px] text-white/70 hover:bg-white/8 hover:text-white md:inline-flex">
          View store
        </Link>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold text-[11px] font-semibold text-[#fffdf8]">{initials}</span>
      </header>
      {navOpen ? (
        <button
          type="button"
          className="fixed inset-x-0 top-14 bottom-0 z-30 bg-black/40 md:hidden"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      ) : null}
      <div className="md:grid md:grid-cols-[220px_1fr]">
        <aside
          id="admin-nav"
          className={`fixed top-14 bottom-0 left-0 z-50 w-[min(20rem,88vw)] overflow-y-auto bg-sidebar px-2 py-3 pb-[env(safe-area-inset-bottom,0px)] shadow-[8px_0_24px_rgba(26,26,26,.18)] md:static md:z-auto md:min-h-[calc(100svh-56px)] md:w-auto md:pt-3 md:shadow-none ${navOpen ? "" : "max-md:hidden"}`}
        >
          <div className="mb-3 rounded-lg bg-white/60 px-3 py-2 sm:hidden">
            <p className="truncate text-[13px] font-medium">{shopName}</p>
            <p className="truncate text-[11px] text-muted">{shopDomain}</p>
            <div className="mt-2 flex flex-col gap-1">
              <Link href={websiteHref} className="min-h-11 rounded-lg px-2 py-2 text-[13px] hover:bg-white">
                View store
              </Link>
              <Link href="/stores" className="min-h-11 rounded-lg px-2 py-2 text-[13px] hover:bg-white">
                All stores
              </Link>
              <button
                type="button"
                className="min-h-11 rounded-lg px-2 py-2 text-left text-[13px] hover:bg-white"
                onClick={() => {
                  void fetch("/api/auth/logout", { method: "POST" }).then(() => window.location.assign("/admin/login"));
                }}
              >
                Log out
              </button>
            </div>
          </div>
          <NavList pathname={pathname} open={open} setOpen={setOpen} websiteHref={websiteHref} />
        </aside>
        <div className="px-3 py-4 pb-[calc(88px+env(safe-area-inset-bottom,0px))] md:px-8 md:py-5 md:pb-5">{children}</div>
      </div>
      <nav
        className="fixed right-0 bottom-0 left-0 z-20 grid grid-cols-5 border-t border-line bg-panel pb-[env(safe-area-inset-bottom,0px)] md:hidden"
        aria-label="Primary"
      >
        {bottomItems.map((item) => {
          const active = isActive(pathname, item.href, item.href === "/admin");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${active ? "font-semibold text-ink" : "text-muted"}`}
            >
              {icons[item.label]}
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${moreActive || navOpen ? "font-semibold text-ink" : "text-muted"}`}
          onClick={() => setNavOpen(true)}
        >
          {icons.Apps}
          More
        </button>
      </nav>
    </div>
  );
}

function isActive(pathname: string, href: string, exact = false) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  pathname,
  open,
  setOpen,
  websiteHref,
}: {
  pathname: string;
  open: string | null;
  setOpen: (value: string | null) => void;
  websiteHref: string;
}) {
  return (
    <>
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
                  className={`flex min-h-11 flex-1 items-center gap-2 px-2 py-2 font-medium md:min-h-0 md:py-1.5 ${active ? "text-ink" : "text-[#4a4a4a] hover:text-ink"}`}
                >
                  {icons[item.label]}
                  {item.label}
                </Link>
                {item.children ? (
                  <button
                    type="button"
                    className="min-h-11 min-w-11 px-2 py-1.5 text-[#8a8a8a] md:min-h-0"
                    aria-label={`${expanded ? "Collapse" : "Expand"} ${item.label}`}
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
                      className={`block min-h-11 rounded-lg px-2 py-2 md:min-h-0 md:py-1 ${pathname === child.href ? "bg-white font-medium shadow-[0_1px_0_rgba(26,26,26,.07)]" : "text-[#616161] hover:text-ink"}`}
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
          className={`flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 font-medium md:min-h-0 md:py-1.5 ${pathname.startsWith("/admin/settings") ? "bg-white shadow-[0_1px_0_rgba(26,26,26,.07)]" : "text-[#4a4a4a]"}`}
        >
          {icons.Settings}
          Settings
        </Link>
        <p className="mt-3 px-2 text-[11px] font-medium tracking-wide text-[#8a8a8a] uppercase">Channels</p>
        <Link href={websiteHref} className="mt-0.5 flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-[#4a4a4a] hover:text-ink md:min-h-0 md:py-1.5">
          {icons.Website}
          Website
        </Link>
        <Link href="/admin/pos" className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-[#4a4a4a] hover:text-ink md:min-h-0 md:py-1.5">
          {icons["In person"]}
          In person
        </Link>
      </div>
    </>
  );
}

function StoreMenu({ shops, onClose }: { shops: Array<{ id: string; name: string; myshopify_domain: string }>; onClose: () => void }) {
  return (
    <div className="absolute right-0 mt-1 w-64 rounded-xl bg-white p-1 text-ink shadow-[0_8px_16px_-4px_rgba(26,26,26,.22)]">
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
      <Link href="/stores" className="mt-1 block min-h-11 rounded-lg px-3 py-2 text-[13px] hover:bg-[#f1f1f1]">
        All stores
      </Link>
      <Link href="/stores/new" className="block min-h-11 rounded-lg px-3 py-2 text-[13px] hover:bg-[#f1f1f1]">
        Add store
      </Link>
      <button
        type="button"
        className="block min-h-11 w-full rounded-lg px-3 py-2 text-left text-[13px] hover:bg-[#f1f1f1]"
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
        className="relative grid h-11 w-11 place-items-center rounded-lg hover:bg-white/8"
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void load();
        }}
      >
        <BellIcon />
        {unread > 0 ? (
          <span className="absolute top-1.5 right-1.5 min-w-4 rounded-full bg-gold px-1 text-center text-[10px] font-bold text-[#fffdf8]">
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
          <Link href="/admin/settings/notifications" className="block border-t border-line px-3 py-2.5 text-[13px] text-accent" onClick={() => setOpen(false)}>
            Notification settings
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
