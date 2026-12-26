"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { bottomNav, sideGroups } from "@/lib/admin/nav";
import { readJson } from "@/lib/http/json";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";
import { useAdminPwa } from "./pwa";
import { MakeitMark, SearchIcon, BellIcon, icons } from "./icons";
import { SideGlyph } from "./side-icons";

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
  const [navOpen, setNavOpen] = useState(false);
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
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("overflow-hidden", navOpen);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("overflow-hidden");
      window.removeEventListener("keydown", onKey);
    };
  }, [navOpen]);

  return (
    <div className="min-h-svh bg-background pt-[calc(3.5rem+env(safe-area-inset-top,0px))]">
      <header className="fixed inset-x-0 top-0 z-40 flex min-h-14 items-center gap-2 border-b border-line bg-white px-2 pt-[env(safe-area-inset-top,0px)] text-ink sm:gap-3 sm:px-3">
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-lg text-ink hover:bg-[#f5f6f8] md:hidden"
          aria-label={navOpen ? "Close menu" : "Open menu"}
          aria-expanded={navOpen}
          aria-controls="admin-nav"
          onClick={() => setNavOpen((value) => !value)}
        >
          <span className="relative block h-3.5 w-4">
            <span className={`absolute left-0 block h-0.5 w-4 bg-ink transition ${navOpen ? "top-1.5 rotate-45" : "top-0"}`} />
            <span className={`absolute top-1.5 left-0 block h-0.5 w-4 bg-ink transition ${navOpen ? "opacity-0" : "opacity-100"}`} />
            <span className={`absolute left-0 block h-0.5 w-4 bg-ink transition ${navOpen ? "top-1.5 -rotate-45" : "top-3"}`} />
          </span>
        </button>
        <Link href="/admin" className="flex shrink-0 items-center gap-2 pr-1 text-ink" aria-label="Yangaa home">
          <MakeitMark fill="#1E40AF" />
          <span className="text-[13px] font-semibold">Yangaa</span>
        </Link>
        <div className="relative min-w-0 flex-1 md:mx-auto md:max-w-[560px]">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find anything"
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
      {navOpen ? (
        <button type="button" className="fixed inset-0 z-30 bg-[rgba(15,23,42,0.36)] md:hidden" aria-label="Close menu" onClick={() => setNavOpen(false)} />
      ) : null}
      <div className="md:pl-[260px]">
        <aside
          id="admin-nav"
          className={`fixed top-[calc(3.5rem+env(safe-area-inset-top,0px))] bottom-0 left-0 z-40 w-[min(280px,86vw)] flex-col border-r border-[#ece7f2] bg-white md:w-[260px] ${navOpen ? "flex" : "hidden md:flex"}`}
        >
          <OwnerBlock name={shopName} storeHref={websiteHref} />
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 pb-24 md:pb-3">
            <SideMenu pathname={pathname} onPick={() => setNavOpen(false)} />
          </div>
          <UpgradeFoot />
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
              <span>{icons[item.label]}</span>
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

function OwnerBlock({ name, storeHref }: { name: string; storeHref: string }) {
  return (
    <div>
      <div className="flex w-full items-center gap-3 px-4 pt-4 pb-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#efe7f7] text-[10px] font-medium text-[#5b2c83]">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-bold leading-tight text-[#1d2433]">{name}</span>
          <span className="block truncate text-xs text-[#98a2b3]">Owner</span>
        </span>
      </div>
      <a
        href={storeHref}
        target="_blank"
        rel="noreferrer"
        className="-mt-1.5 mb-3 ml-12 inline-flex w-fit items-center gap-1 text-sm font-semibold text-[#5b2c83] hover:underline"
      >
        Visit Store
        <svg viewBox="0 0 256 256" className="h-3.5 w-3.5 shrink-0 translate-y-px fill-current" aria-hidden>
          <path d="M224,104a8,8,0,0,1-16,0V59.32l-66.33,66.34a8,8,0,0,1-11.32-11.32L196.68,48H152a8,8,0,0,1,0-16h64a8,8,0,0,1,8,8Zm-40,24a8,8,0,0,0-8,8v72H48V80h72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,80V208a16,16,0,0,0,16,16H176a16,16,0,0,0,16-16V136A8,8,0,0,0,184,128Z" />
        </svg>
      </a>
      <div className="mx-4 border-t border-dashed border-[#e4e0ea]" />
    </div>
  );
}

function UpgradeFoot() {
  return (
    <div className="px-4 py-3 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-4">
      <div className="mb-3 border-t border-dashed border-[#e4e0ea]" />
      <Link href="/admin/settings/plan" className="flex items-center justify-between gap-2 rounded-xl bg-[#f4f1f6] px-4 py-3 text-sm font-semibold text-[#1d2433] hover:bg-[#ece7f2]">
        <span className="flex items-center gap-1.5">
          Upgrade to
          <span className="inline-flex items-center rounded bg-gradient-to-r from-[#1A327D] to-[#5b2c83] px-1.5 py-1 text-[11px] font-bold uppercase italic leading-none tracking-tight text-white">
            PRO
          </span>
        </span>
        <svg viewBox="0 0 256 256" className="h-4 w-4 shrink-0 fill-current" aria-hidden>
          <path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z" />
        </svg>
      </Link>
    </div>
  );
}

function SideMenu({ pathname, onPick }: { pathname: string; onPick?: () => void }) {
  return (
    <nav>
      {sideGroups.map((group, index) => (
        <div key={group.label} className={index === 0 ? "px-2 py-1.5" : "mt-2 border-t border-dashed border-[#e4e0ea] px-2 pt-3"}>
          <p className="flex h-8 items-center px-3 text-[11px] font-semibold tracking-wide text-[#98a2b3]">{group.label}</p>
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <SideRow key={item.label} item={item} pathname={pathname} onPick={onPick} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SideRow({ item, pathname, onPick }: { item: (typeof sideGroups)[number]["items"][number]; pathname: string; onPick?: () => void }) {
  const childOn = item.children?.some((child) => isActive(pathname, child.href, Boolean(child.exact))) ?? false;
  const [open, setOpen] = useState(childOn);
  useEffect(() => {
    if (childOn) setOpen(true);
  }, [childOn]);
  const on = isActive(pathname, item.href, Boolean(item.exact)) || childOn;
  const row = "flex h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 text-left text-[15px] font-medium";
  return (
    <div>
      {item.children ? (
        <button type="button" onClick={() => setOpen((value) => !value)} className={`${row} w-full text-[#344054]`} aria-expanded={open}>
          <span className={`grid size-7 shrink-0 place-items-center rounded-md ${open ? "bg-[#5b2c83] text-white" : "text-[#667085]"}`}>
            <SideGlyph name={item.label} />
          </span>
          <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
          {item.badge ? <span className="rounded-full bg-[#efe7f7] px-1.5 py-0.5 text-[10px] font-semibold text-[#5b2c83]">{item.badge}</span> : null}
          <svg viewBox="0 0 256 256" className={`h-4 w-4 shrink-0 fill-[#98a2b3] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
            <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
          </svg>
        </button>
      ) : (
        <Link href={item.href} onClick={onPick} className={`${row} ${on ? "bg-[#f4f1f6] text-[#1d2433]" : "text-[#344054] hover:bg-[#faf8fb]"}`}>
          <span className="grid size-7 shrink-0 place-items-center text-[#5b2c83]">
            <SideGlyph name={item.label} />
          </span>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.badge ? <span className="rounded-full bg-[#efe7f7] px-1.5 py-0.5 text-[10px] font-semibold text-[#5b2c83]">{item.badge}</span> : null}
        </Link>
      )}
      {item.children && open ? (
        <div className="mx-3.5 flex flex-col gap-1 border-l border-[#e4e0ea] px-2.5 py-0.5">
          {item.children.map((child) => {
            const active = isActive(pathname, child.href, Boolean(child.exact));
            return (
              <Link
                key={child.href + child.label}
                href={child.href}
                onClick={onPick}
                className={`flex min-h-9 items-center rounded-lg px-2 py-1.5 text-[14px] ${active ? "bg-[#f4f1f6] font-semibold text-[#1d2433]" : "text-[#475467] hover:bg-[#faf8fb]"}`}
              >
                <span className="min-w-0 flex-1 truncate">{child.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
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
