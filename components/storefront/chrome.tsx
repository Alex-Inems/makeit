"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { imageFor, productImages } from "@/lib/shop/media";
import { storeFetch, storeHref } from "@/lib/storefront/client";

type MenuItem = { title: string; url: string; position: number };
type Catalog = {
  shop?: { name: string; brand_color?: string | null };
  menus?: Array<{ handle: string; menu_items: MenuItem[] }>;
  policies?: Array<{ handle: string; title: string }>;
  collections?: Array<{ handle: string; title: string }>;
  products?: Array<{ handle: string; title: string; product_variants?: Array<{ price: number; compare_at_price: number | null }> }>;
  error?: string;
};

export function StoreChrome({
  children,
  shopName,
}: {
  children: React.ReactNode;
  shopName?: string | null;
}) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-white">{children}</div>}>
      <StoreChromeInner shopName={shopName}>{children}</StoreChromeInner>
    </Suspense>
  );
}

function StoreChromeInner({
  children,
  shopName,
}: {
  children: React.ReactNode;
  shopName?: string | null;
}) {
  const pathname = usePathname();
  const [data, setData] = useState<Catalog>({});
  const [count, setCount] = useState(0);
  const href = (path: string) => storeHref(path, pathname);

  useEffect(() => {
    void storeFetch("/api/shop/catalog", undefined, pathname)
      .then((res) => res.json())
      .then(setData);
    void storeFetch("/api/shop/cart", undefined, pathname)
      .then((res) => res.json())
      .then((json) => setCount((json.lines ?? []).reduce((sum: number, line: { quantity: number }) => sum + line.quantity, 0)));
  }, [pathname]);

  const main = data.menus?.find((m) => m.handle === "main-menu")?.menu_items ?? [
    { title: "Catalog", url: "/collections/all", position: 1 },
    { title: "About", url: "/pages/about", position: 2 },
  ];
  const name = data.shop?.name ?? shopName ?? "MAKEIT";

  return (
    <div className="min-h-svh bg-white">
      <p className="bg-ink py-2.5 text-center text-[12px] tracking-wide text-cream">
        {data.shop?.name ? `${data.shop.name} · Powered by MAKEIT` : "Powered by MAKEIT"}
      </p>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1200px] items-center gap-6 px-5 py-4">
          <nav className="hidden flex-1 gap-6 text-[14px] md:flex">
            {main
              .slice()
              .sort((a, b) => a.position - b.position)
              .map((item) => (
                <Link key={item.url} href={href(item.url)} className="tracking-wide hover:underline">
                  {item.title}
                </Link>
              ))}
          </nav>
          <Link href={href("/")} className="text-[22px] font-semibold tracking-[0.18em]">
            {name}
          </Link>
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
                <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] text-cream">
                  {count}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>
      {data.error ? (
        <p className="border-b border-line bg-cream px-5 py-3 text-center text-[13px] text-muted">{data.error}</p>
      ) : null}
      {children}
      <footer className="mt-20 border-t border-line bg-cream">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 md:grid-cols-4">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.16em]">{name}</p>
            <p className="mt-3 max-w-xs text-[14px] leading-6 text-muted">A MAKEIT storefront for this business.</p>
          </div>
          <FooterCol
            title="Shop"
            links={[
              { href: href("/collections/all"), label: "All products" },
              { href: href("/collections/apparel"), label: "Apparel" },
            ]}
          />
          <FooterCol
            title="Info"
            links={[
              { href: href("/pages/about"), label: "About" },
              { href: href("/pages/contact"), label: "Contact" },
              { href: href("/search"), label: "Search" },
            ]}
          />
          <div>
            <p className="text-[13px] font-semibold tracking-wide">Policies</p>
            <ul className="mt-3 space-y-2 text-[14px] text-[#6a6a6a]">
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
                  <Link href={href(`/policies/${p.handle}`)} className="hover:text-[#121212]">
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

function FooterCol({ title, links }: { title: string; links: Array<{ href: string; label: string }> }) {
  return (
    <div>
      <p className="text-[13px] font-semibold tracking-wide">{title}</p>
      <ul className="mt-3 space-y-2 text-[14px] text-[#6a6a6a]">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="hover:text-[#121212]">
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
  };
}) {
  return (
    <Suspense fallback={<div className="aspect-[3/4] bg-[#f3f3ee]" />}>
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
  };
}) {
  const pathname = usePathname();
  const price = product.product_variants?.[0]?.price ?? 0;
  const compare = product.product_variants?.[0]?.compare_at_price;
  return (
    <Link href={storeHref(`/products/${product.handle}`, pathname)} className="group">
      <div className="aspect-[3/4] overflow-hidden bg-[#f3f3ee]">
        {productImages[product.handle] ? (
          <img src={imageFor(product.handle)} alt={product.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : null}
      </div>
      <p className="mt-3 text-[14px]">{product.title}</p>
      <p className="mt-1 text-[14px]">
        {formatMoney(price)}
        {compare ? <span className="ml-2 text-[#6a6a6a] line-through">{formatMoney(compare)}</span> : null}
      </p>
    </Link>
  );
}
