"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { imageFor, productImages } from "@/lib/shop/media";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { defaultStudioTheme, getThemePreset, publicTheme, themeCssVars, type ShopTheme } from "@/lib/themes/presets";

type MenuItem = { title: string; url: string; position: number };
type Catalog = {
  shop?: { name: string; brand_color?: string | null; logo_url?: string | null; city?: string | null; email?: string | null };
  menus?: Array<{ handle: string; menu_items: MenuItem[] }>;
  policies?: Array<{ handle: string; title: string }>;
  collections?: Array<{ handle: string; title: string }>;
  products?: Array<{
    handle: string;
    title: string;
    product_variants?: Array<{ price: number; compare_at_price: number | null }>;
    product_media?: Array<{ src?: string | null; alt?: string | null }>;
  }>;
  theme?: ReturnType<typeof publicTheme>;
  error?: string;
};

export function StoreChrome({
  children,
  shopName,
  theme,
}: {
  children: React.ReactNode;
  shopName?: string | null;
  theme?: ShopTheme | null;
}) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-white">{children}</div>}>
      <StoreChromeInner shopName={shopName} theme={theme}>
        {children}
      </StoreChromeInner>
    </Suspense>
  );
}

function StoreChromeInner({
  children,
  shopName,
  theme,
}: {
  children: React.ReactNode;
  shopName?: string | null;
  theme?: ShopTheme | null;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [data, setData] = useState<Catalog>({});
  const [count, setCount] = useState(0);
  const href = (path: string) => storeHref(path, pathname);
  const live = data.theme ? ({ ...theme, ...data.theme } as ShopTheme) : theme || defaultStudioTheme();
  const preset = getThemePreset(live.preset);
  const settings = live.settings;
  const vars = useMemo(() => themeCssVars(settings), [settings]);

  useEffect(() => {
    void storeFetch("/api/shop/catalog", undefined, pathname)
      .then((res) => res.json())
      .then(setData);
    void storeFetch("/api/shop/cart", undefined, pathname)
      .then((res) => res.json())
      .then((json) => setCount((json.lines ?? []).reduce((sum: number, line: { quantity: number }) => sum + line.quantity, 0)));
  }, [pathname, searchParams]);

  const main = data.menus?.find((m) => m.handle === "main-menu")?.menu_items ?? [
    { title: "Catalog", url: "/collections/all", position: 1 },
    { title: "About", url: "/pages/about", position: 2 },
  ];
  const nav = main.slice().sort((a, b) => a.position - b.position);
  const name = data.shop?.name ?? shopName ?? "MAKEIT";
  const logoUrl = settings.logo.url || data.shop?.logo_url || "";
  const announcement = settings.announcement.enabled
    ? settings.announcement.text.trim() || (data.shop?.name ? `${data.shop.name} · Powered by MAKEIT` : "Powered by MAKEIT")
    : "";

  return (
    <div
      className={`store-theme min-h-svh ${preset.rounded ? "store-theme-rounded" : ""} ${preset.dense ? "store-theme-dense" : ""}`}
      data-preset={preset.id}
      data-heading={preset.headingFont}
      data-header={preset.header}
      style={vars}
    >
      {live.preview ? (
        <p className="bg-[color:var(--store-accent)] py-2 text-center text-[12px] text-[color:var(--store-bg)]">
          Previewing {live.name}. Publish it from Website → Themes to make this the live look.
        </p>
      ) : null}
      {announcement ? (
        <p className="bg-[color:var(--store-text)] py-2.5 text-center text-[12px] tracking-wide text-[color:var(--store-bg)]">{announcement}</p>
      ) : null}
      <StoreHeader presetHeader={preset.header} name={name} logoUrl={logoUrl} nav={nav} href={href} count={count} />
      <nav className="flex gap-5 overflow-x-auto border-b border-[color:var(--store-surface)] px-5 py-2 text-[13px] md:hidden">
        {nav.map((item) => (
          <Link key={item.url} href={href(item.url)} className="whitespace-nowrap tracking-wide">
            {item.title}
          </Link>
        ))}
      </nav>
      {data.error ? (
        <p className="border-b border-[color:var(--store-surface)] bg-[color:var(--store-surface)] px-5 py-3 text-center text-[13px] text-[color:var(--store-muted)]">
          {data.error}
        </p>
      ) : null}
      {children}
      <footer className="mt-20 border-t border-[color:var(--store-surface)] bg-[color:var(--store-surface)]">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 md:grid-cols-4">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.16em]">{name}</p>
            <p className="mt-3 max-w-xs text-[14px] leading-6 text-[color:var(--store-muted)]">
              {settings.footer?.tagline || (data.shop?.city ? `${name} ships from ${data.shop.city}.` : `${name} is open for orders.`)}
            </p>
            {data.shop?.email ? <p className="mt-3 text-[13px] text-[color:var(--store-muted)]">{data.shop.email}</p> : null}
          </div>
          <FooterCol
            title="Shop"
            links={[
              { href: href("/collections/all"), label: "All products" },
              ...(data.collections ?? []).slice(0, 4).map((collection) => ({
                href: href(`/collections/${collection.handle}`),
                label: collection.title,
              })),
            ]}
          />
          <FooterCol
            title="Info"
            links={[
              { href: href("/pages/about"), label: "About" },
              { href: href("/pages/faq"), label: "FAQ" },
              { href: href("/blogs/news"), label: "Journal" },
              { href: href("/pages/contact"), label: "Contact" },
              { href: href("/search"), label: "Search" },
            ]}
          />
          <div>
            <p className="text-[13px] font-semibold tracking-wide">Policies</p>
            <ul className="mt-3 space-y-2 text-[14px] text-[color:var(--store-muted)]">
              {(data.policies?.length
                ? data.policies
                : [
                    { handle: "refund-policy", title: "Refund policy" },
                    { handle: "privacy-policy", title: "Privacy policy" },
                    { handle: "terms-of-service", title: "Terms of service" },
                    { handle: "shipping-policy", title: "Shipping policy" },
                  ]
              ).map((p) => (
                <li key={p.handle}>
                  <Link href={href(`/policies/${p.handle}`)} className="hover:text-[color:var(--store-text)]">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}

function StoreHeader({
  presetHeader,
  name,
  logoUrl,
  nav,
  href,
  count,
}: {
  presetHeader: "centered" | "left" | "split" | "utility";
  name: string;
  logoUrl: string;
  nav: MenuItem[];
  href: (path: string) => string;
  count: number;
}) {
  const brand = (
    <Link href={href("/")} className="store-brand text-[22px] font-semibold tracking-[0.18em]">
      {logoUrl ? <img src={logoUrl} alt={name} className="h-8 max-w-[160px] object-contain" /> : name}
    </Link>
  );
  const links = (
    <nav className="hidden flex-1 gap-6 text-[14px] md:flex">
      {nav.map((item) => (
        <Link key={item.url} href={href(item.url)} className="tracking-wide hover:underline">
          {item.title}
        </Link>
      ))}
    </nav>
  );
  const tools = (
    <div className="flex flex-1 items-center justify-end gap-4">
      <Link href={href("/search")} aria-label="Search" className="p-1">
        <SearchGlyph />
      </Link>
      <Link href={href("/account/login")} aria-label="Account" className="p-1">
        <AccountGlyph />
      </Link>
      <Link href={href("/cart")} aria-label="Cart" className="relative p-1">
        <BagGlyph />
        {count > 0 ? (
          <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-[color:var(--store-accent)] px-1 text-[10px] text-[color:var(--store-bg)]">
            {count}
          </span>
        ) : null}
      </Link>
    </div>
  );

  if (presetHeader === "left") {
    return (
      <header className="border-b border-[color:var(--store-surface)]">
        <div className="mx-auto flex max-w-[1200px] items-center gap-8 px-5 py-3">
          {brand}
          {links}
          {tools}
        </div>
      </header>
    );
  }
  if (presetHeader === "utility") {
    return (
      <header className="border-b border-[color:var(--store-surface)] text-[13px]">
        <div className="mx-auto flex max-w-[1200px] items-center gap-4 px-5 py-2">
          {brand}
          {links}
          {tools}
        </div>
      </header>
    );
  }
  if (presetHeader === "split") {
    return (
      <header className="border-b border-[color:var(--store-surface)]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-5 py-5">
          {brand}
          <div className="flex items-center gap-8">
            {links}
            {tools}
          </div>
        </div>
      </header>
    );
  }
  return (
    <header className="border-b border-[color:var(--store-surface)]">
      <div className="mx-auto flex max-w-[1200px] items-center gap-6 px-5 py-4">
        {links}
        <div className="flex-1 text-center md:flex-none">{brand}</div>
        {tools}
      </div>
    </header>
  );
}

function FooterCol({ title, links }: { title: string; links: Array<{ href: string; label: string }> }) {
  const unique = links.filter((link, index) => links.findIndex((item) => item.href === link.href) === index);
  return (
    <div>
      <p className="text-[13px] font-semibold tracking-wide">{title}</p>
      <ul className="mt-3 space-y-2 text-[14px] text-[color:var(--store-muted)]">
        {unique.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="hover:text-[color:var(--store-text)]">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </svg>
  );
}
function AccountGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 19c1.2-3.2 3.7-5 7-5s5.8 1.8 7 5" />
    </svg>
  );
}
function BagGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M6 8h12l-1 12H7L6 8Z" />
      <path d="M9 8V7a3 3 0 0 1 6 0v1" />
    </svg>
  );
}

export function ProductCard(props: {
  product: {
    handle: string;
    title: string;
    product_variants?: Array<{ price: number; compare_at_price: number | null }>;
    product_media?: Array<{ src?: string | null; alt?: string | null }>;
  };
}) {
  return (
    <Suspense fallback={<div className="store-product-media bg-[color:var(--store-surface)]" />}>
      <ProductCardInner product={props.product} />
    </Suspense>
  );
}

function ProductCardInner({
  product,
}: {
  product: {
    handle: string;
    title: string;
    product_variants?: Array<{ price: number; compare_at_price: number | null }>;
    product_media?: Array<{ src?: string | null; alt?: string | null }>;
  };
}) {
  const pathname = usePathname();
  const price = product.product_variants?.[0]?.price ?? 0;
  const compare = product.product_variants?.[0]?.compare_at_price;
  const src = product.product_media?.find((item) => item.src)?.src || (productImages[product.handle] ? imageFor(product.handle) : "");
  return (
    <Link href={storeHref(`/products/${product.handle}`, pathname)} className="store-product-card group">
      <div className="store-product-media overflow-hidden bg-[color:var(--store-surface)]">
        {src ? (
          <img src={src} alt={product.product_media?.[0]?.alt || product.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : null}
      </div>
      <p className="mt-3 text-[14px]">{product.title}</p>
      <p className="mt-1 text-[14px]">
        {formatMoney(price)}
        {compare ? <span className="ml-2 text-[color:var(--store-muted)] line-through">{formatMoney(compare)}</span> : null}
      </p>
    </Link>
  );
}
