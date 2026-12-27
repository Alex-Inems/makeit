"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { bottomNav, settingsNav, sideGroups } from "@/lib/admin/nav";
import { readJson } from "@/lib/http/json";
import { formatMoney } from "@/lib/shop/money";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";
import { useAdminPwa } from "./pwa";
import { MakeitMark, SearchIcon, icons } from "./icons";
import { SideGlyph, gearPath } from "./side-icons";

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
  const [hint, setHint] = useState(0);
  const [plan, setPlan] = useState("Starter");
  const [walletLabel, setWalletLabel] = useState("₦0");
  const [walletHidden, setWalletHidden] = useState(true);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<{
    products: Array<{ id: string; title: string }>;
    orders: Array<{ id: string; name: string }>;
    customers: Array<{ id: string; email: string; first_name: string | null }>;
  } | null>(null);
  const pageHits = q.trim()
    ? ADMIN_PAGES.filter((page) => page.label.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6)
    : [];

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
      const shop = json.shop as { name?: string; plan?: string; shop_domain?: string; primary_domain?: string } | undefined;
      if (shop?.name) setShopName(shop.name);
      if (shop?.plan) setPlan(shop.plan === "trial" ? "Starter" : shop.plan);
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
      const balanceJson = await fetch("/api/shop/balance")
        .then((res) => readJson(res, { balance: { available: 0 } }))
        .catch(() => ({ balance: { available: 0 } }));
      const available = Number((balanceJson as { balance?: { available?: number } }).balance?.available || 0);
      setWalletLabel(formatMoney(available));
    }
    void boot();
  }, []);

  useEffect(() => {
    if (!q.trim()) {
      setResults(null);
      return;
    }
    setSearching(true);
    const id = window.setTimeout(() => {
      void fetch(`/api/shop/search?q=${encodeURIComponent(q.trim())}`, { credentials: "same-origin", cache: "no-store" })
        .then(async (res) => {
          const json = await readJson(res, { products: [], orders: [], customers: [] });
          if (!res.ok) return { products: [], orders: [], customers: [] };
          return {
            products: json.products ?? [],
            orders: json.orders ?? [],
            customers: json.customers ?? [],
          };
        })
        .then(setResults)
        .catch(() => setResults({ products: [], orders: [], customers: [] }))
        .finally(() => setSearching(false));
    }, 180);
    return () => window.clearTimeout(id);
  }, [q]);

  useEffect(() => {
    setSwitcher(false);
    setResults(null);
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    const id = window.setInterval(() => setHint((value) => (value + 1) % SEARCH_HINTS.length), 2400);
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    const onPointer = (event: MouseEvent) => {
      if (!searchBoxRef.current?.contains(event.target as Node)) setResults(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
    };
  }, []);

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
    <div className="min-h-svh bg-background pt-[calc(7.25rem+env(safe-area-inset-top,0px))] md:pt-[calc(4rem+env(safe-area-inset-top,0px))]">
      <header className="fixed inset-x-0 top-0 z-[46] flex min-h-16 flex-wrap items-center gap-2 border-b border-line bg-white px-2 pt-[env(safe-area-inset-top,0px)] text-ink sm:gap-3 sm:px-3 md:flex-nowrap">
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
          <span className="hidden md:inline-flex">
            <MakeitMark fill="#1E40AF" />
          </span>
          <span className="text-[15px] font-semibold md:text-[13px]">Yangaa</span>
        </Link>
        <div ref={searchBoxRef} className="order-last w-full basis-full pb-2 md:order-none md:relative md:mx-auto md:w-auto md:max-w-[560px] md:flex-1 md:basis-auto md:pb-0">
        <div className="relative min-w-0">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#667085]" />
          <input
            ref={searchRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => {
              if (q.trim() && !results) setSearching(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQ("");
                setResults(null);
                searchRef.current?.blur();
              }
              if (event.key === "Enter") {
                const first =
                  pageHits[0]?.href ||
                  (results?.products[0] ? `/admin/products/${results.products[0].id}` : "") ||
                  (results?.orders[0] ? `/admin/orders/${results.orders[0].id}` : "") ||
                  (results?.customers[0] ? `/admin/customers/${results.customers[0].id}` : "");
                if (first) {
                  event.preventDefault();
                  setQ("");
                  setResults(null);
                  window.location.assign(first);
                }
              }
            }}
            placeholder={q ? "" : SEARCH_HINTS[hint]}
            aria-label="Search"
            autoComplete="off"
            className="h-11 w-full rounded-full border border-[#e4e7ec] bg-[#f8fafc] pr-16 pl-10 text-[15px] text-[#1d2433] outline-none placeholder:text-[#667085] focus:border-[#ff751f] focus:bg-white focus:shadow-[0_0_0_3px_rgba(255,117,31,0.14)] md:h-10"
          />
          {q ? (
            <button
              type="button"
              className="absolute top-1/2 right-2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-[16px] text-[#667085] hover:bg-[#eef2f6]"
              aria-label="Clear search"
              onClick={() => {
                setQ("");
                setResults(null);
                searchRef.current?.focus();
              }}
            >
              ×
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded-md border border-line bg-white px-1.5 py-0.5 text-[11px] font-medium text-muted md:inline">Ctrl K</kbd>
          )}
          {q.trim() ? (
            <div className="absolute z-50 mt-2 max-h-[70vh] w-full overflow-y-auto rounded-2xl border border-[#ece7f2] bg-white p-2 text-ink shadow-[0_16px_32px_-12px_rgba(16,24,40,.28)]">
              {searching && !results && !pageHits.length ? <p className="px-3 py-3 text-[14px] text-[#667085]">Searching…</p> : null}
              <SearchGroup label="Pages" items={pageHits} onPick={() => { setQ(""); setResults(null); }} />
              <SearchGroup label="Products" items={(results?.products ?? []).map((p) => ({ href: `/admin/products/${p.id}`, label: p.title }))} onPick={() => { setQ(""); setResults(null); }} />
              <SearchGroup label="Orders" items={(results?.orders ?? []).map((o) => ({ href: `/admin/orders/${o.id}`, label: o.name }))} onPick={() => { setQ(""); setResults(null); }} />
              <SearchGroup
                label="Customers"
                items={(results?.customers ?? []).map((c) => ({
                  href: `/admin/customers/${c.id}`,
                  label: `${c.first_name ?? ""} ${c.email}`.trim(),
                }))}
                onPick={() => { setQ(""); setResults(null); }}
              />
              {!searching && results && !pageHits.length && !results.products.length && !results.orders.length && !results.customers.length ? (
                <p className="px-3 py-3 text-[14px] text-[#667085]">No matches for “{q.trim()}”.</p>
              ) : null}
            </div>
          ) : null}
        </div>
        </div>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
        <Link href="/admin/orders/abandoned" aria-label="Cart" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-ink hover:bg-[#f5f6f8]">
          <svg viewBox="0 0 256 256" className="h-5 w-5 fill-current" aria-hidden>
            <path d="M230.14,58.87A8,8,0,0,0,224,56H62.68L56.6,22.57A8,8,0,0,0,48.73,16H24a8,8,0,0,0,0,16h18L67.56,172.29a24,24,0,0,0,5.33,11.27,28,28,0,1,0,44.4,8.44h45.42A27.75,27.75,0,0,0,160,204a28,28,0,1,0,28-28H91.17a8,8,0,0,1-7.87-6.57L80.13,152h116a24,24,0,0,0,23.61-19.71l12.16-66.86A8,8,0,0,0,230.14,58.87ZM104,204a12,12,0,1,1-12-12A12,12,0,0,1,104,204Zm96,0a12,12,0,1,1-12-12A12,12,0,0,1,200,204Zm4.71-74.57A8,8,0,0,1,196.1,136H77.22L65.59,72H214.41Z" />
          </svg>
        </Link>
        <InboxBell />
        <button
          type="button"
          className="hidden h-10 min-w-10 items-center justify-center rounded-lg px-2 text-[13px] font-semibold text-ink hover:bg-[#f5f6f8] sm:inline-flex"
          aria-label="Language"
        >
          EN
        </button>
        <div className="relative">
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-[#f5f6f8] sm:px-2"
            aria-label="Profile"
            onClick={() => setSwitcher((value) => !value)}
          >
            <span className="hidden sm:block text-right">
              <span className="block text-[12px] font-semibold leading-tight text-ink">Creator</span>
              <span className="block text-[11px] capitalize leading-tight text-muted">{plan}</span>
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#fff1e8] text-[11px] font-semibold text-[#ff751f]">{initials}</span>
          </button>
          {switcher ? <StoreMenu shops={shops} websiteHref={websiteHref} onClose={() => setSwitcher(false)} /> : null}
        </div>
        </div>
      </header>
      {navOpen ? (
        <button type="button" className="fixed inset-0 z-[45] bg-[rgba(15,23,42,0.36)] md:hidden" aria-label="Close menu" onClick={() => setNavOpen(false)} />
      ) : null}
      <div className="md:pl-[256px]">
        <aside
          id="admin-nav"
          className={`fixed top-[calc(4rem+env(safe-area-inset-top,0px))] bottom-0 left-0 z-50 w-[min(280px,86vw)] flex-col border-r border-[#ece7f2] bg-white md:w-[256px] ${navOpen ? "flex" : "hidden md:flex"}`}
        >
          <OwnerBlock name={shopName} storeHref={websiteHref} />
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 pb-24 md:pb-3">
            <SideMenu pathname={pathname} onPick={() => setNavOpen(false)} />
          </div>
          <WalletFoot
            amount={walletHidden ? "••••••" : walletLabel}
            hidden={walletHidden}
            onToggle={() => setWalletHidden((value) => !value)}
          />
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

const SEARCH_HINTS = ["Search products", "Search sales", "Search customers", "Search pages", "Search payouts"];

const ADMIN_PAGES = [
  ...sideGroups.flatMap((group) =>
    group.items.flatMap((item) => [{ href: item.href, label: item.label }, ...(item.children ?? []).map((child) => ({ href: child.href, label: child.label }))]),
  ),
  ...settingsNav.map((item) => ({ href: item.href, label: item.label })),
].filter((page, index, list) => list.findIndex((item) => item.href === page.href && item.label === page.label) === index);

function isActive(pathname: string, href: string, exact = false) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function OwnerBlock({ name, storeHref }: { name: string; storeHref: string }) {
  return (
    <div>
      <div className="flex w-full items-center gap-3 px-4 pt-4 pb-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#fff1e8] text-[10px] font-medium text-[#ff751f]">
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
        className="-mt-1.5 mb-3 ml-12 inline-flex w-fit items-center gap-1 text-sm font-semibold text-[#ff751f] hover:underline"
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

function WalletFoot({ amount, hidden, onToggle }: { amount: string; hidden: boolean; onToggle: () => void }) {
  return (
    <div className="px-4 pt-2">
      <div className="mb-2 border-t border-dashed border-[#e4e0ea]" />
      <div className="flex items-center justify-between gap-2 rounded-xl px-1 py-1">
        <Link href="/admin/balance" className="min-w-0">
          <span className="block text-[11px] font-medium text-[#98a2b3]">Wallet</span>
          <span className="block truncate text-[15px] font-semibold text-[#1d2433]">{amount}</span>
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="grid size-8 place-items-center rounded-lg text-[#667085] hover:bg-[#fff6f0]"
            aria-label={hidden ? "Show wallet balance" : "Hide wallet balance"}
            onClick={onToggle}
          >
            <svg viewBox="0 0 256 256" className="h-4 w-4 fill-current" aria-hidden>
              {hidden ? (
                <path d="M53.92,34.62A8,8,0,1,0,42.08,45.38L61.32,66.55C25,88.84,9.38,123.2,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208a127.11,127.11,0,0,0,52.07-10.83l22,24.21a8,8,0,1,0,11.84-10.76Zm47.33,75.84,41.67,45.85a32,32,0,0,1-41.67-45.85ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.16,133.16,0,0,1,25,128a133.33,133.33,0,0,1,23.07-30.75A110.7,110.7,0,0,1,72.86,79.11l20,22A48,48,0,0,0,154.64,160l14.55,16A111.16,111.16,0,0,1,128,192Zm6-95.43a8,8,0,0,1,3-15.72,48.16,48.16,0,0,1,38.77,42.64,8,8,0,0,1-7.22,8.71,6.39,6.39,0,0,1-.75,0,8,8,0,0,1-8-7.26A32.09,32.09,0,0,0,134,96.57Zm113.28,34.69c-.42.94-10.55,23.37-33.36,43.8a8,8,0,1,1-10.67-11.92A132.77,132.77,0,0,0,231.05,128a133.15,133.15,0,0,0-23.07-30.77C185.67,75.19,158.78,64,128,64a118.37,118.37,0,0,0-19.36,1.57A8,8,0,1,1,106,49.79,134,134,0,0,1,128,48c34.88,0,66.57,13.26,91.66,38.35,18.83,18.83,27.3,37.62,27.65,38.41A8,8,0,0,1,247.31,131.26Z" />
              ) : (
                <path d="M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.16,133.16,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z" />
              )}
            </svg>
          </button>
          <Link href="/admin/settings/payments" className="grid size-8 place-items-center rounded-lg text-[#667085] hover:bg-[#fff6f0]" aria-label="Payout settings">
            <svg viewBox="0 0 256 256" className="h-4 w-4 fill-current" aria-hidden>
              <path d={gearPath} />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}

function UpgradeFoot() {
  return (
    <div className="px-4 py-3 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-4">
      <div className="mb-3 border-t border-dashed border-[#e4e0ea]" />
      <Link href="/admin/settings/plan" className="flex items-center justify-between gap-2 rounded-xl bg-[#fff6f0] px-4 py-3 text-sm font-semibold text-[#1d2433] hover:bg-[#ece7f2]">
        <span className="flex items-center gap-1.5">
          Upgrade to
          <span className="inline-flex items-center rounded bg-gradient-to-r from-[#1A327D] to-[#ff751f] px-1.5 py-1 text-[11px] font-bold uppercase italic leading-none tracking-tight text-white">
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
          <span className={`grid size-7 shrink-0 place-items-center rounded-md ${open ? "bg-[#ff751f] text-white" : "text-[#667085]"}`}>
            <SideGlyph name={item.label} />
          </span>
          <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
          {item.badge ? <span className="rounded-full bg-[#fff1e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#ff751f]">{item.badge}</span> : null}
          <svg viewBox="0 0 256 256" className={`h-4 w-4 shrink-0 fill-[#98a2b3] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
            <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
          </svg>
        </button>
      ) : (
        <Link href={item.href} onClick={onPick} className={`${row} ${on ? "bg-[#fff6f0] text-[#1d2433]" : "text-[#344054] hover:bg-[#faf8fb]"}`}>
          <span className="grid size-7 shrink-0 place-items-center text-[#ff751f]">
            <SideGlyph name={item.label} />
          </span>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.badge ? <span className="rounded-full bg-[#fff1e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#ff751f]">{item.badge}</span> : null}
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
                className={`flex min-h-9 items-center rounded-lg px-2 py-1.5 text-[14px] ${active ? "bg-[#fff6f0] font-semibold text-[#1d2433]" : "text-[#475467] hover:bg-[#faf8fb]"}`}
              >
                <span className="min-w-0 flex-1 truncate">{child.label}</span>
                {child.badge ? <span className="rounded-full bg-[#fff1e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#ff751f]">{child.badge}</span> : null}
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
        <svg viewBox="0 0 256 256" className="h-5 w-5 fill-current" aria-hidden>
          <path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z" />
        </svg>
        {unread > 0 ? (
          <span className="absolute top-1 right-1 min-w-4 rounded-full bg-[#ff751f] px-1 text-center text-[10px] font-bold text-white">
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

function SearchGroup({
  label,
  items,
  onPick,
}: {
  label: string;
  items: Array<{ href: string; label: string }>;
  onPick?: () => void;
}) {
  if (!items.length) return null;
  return (
    <div className="mb-1">
      <p className="px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#98a2b3] uppercase">{label}</p>
      {items.map((item) => (
        <Link
          key={`${label}-${item.href}-${item.label}`}
          href={item.href}
          onClick={onPick}
          className="block min-h-11 rounded-xl px-3 py-2.5 text-[15px] text-[#1d2433] hover:bg-[#fff6f0]"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
