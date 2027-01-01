"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { whatsappHref, type StoreBrand } from "@/lib/storefront/model";
import { checkoutMethods, normalizeMethod, paymentLabel, type PaymentMethodId } from "@/lib/shop/payments";
import { MakeitMark } from "@/components/admin/icons";
import { readCookieChoice } from "@/components/legal/cookie-choice";
import { brandCopy, DEFAULT_DELIVERY, emptyStoreBrand } from "@/lib/storefront/defaults";
import { storeFetch, storeHref, currentStoreSlug } from "@/lib/storefront/client";
import { readOfflineCatalog, writeOfflineCatalog } from "@/lib/storefront/offline-catalog";
import { isStoreTabActive, storeLook, storePathname } from "@/lib/storefront/nav";
import { parseStoreTemplate, type StoreTemplateId } from "@/lib/storefront/template";
import { applyPreviewLook, DARK_SURFACE, isEditorialLook, layoutForLook, LIGHT_SURFACE, lookName, lookThemeVars, parseStoreLook } from "@/lib/storefront/templates";
import { StoreGlyph } from "./icons";
import { fontStack, storeFontStylesheet } from "@/lib/storefront/fonts";
import { storeInitial, themeVars } from "@/lib/storefront/theme";
import { AnnouncementBar } from "./announcement-bar";
import { ProductCard } from "./product-card";
import { WhatsAppWidget } from "./whatsapp-widget";
import { OrisisBar, OrisisFooter } from "./looks/orisis";
import { MetaPixel } from "./meta-pixel";

export { ProductCard };

export function StoreChrome({
  children,
  brand,
  template = "1",
  previewLook,
  savedLook,
  hideFooter = false,
}: {
  children: React.ReactNode;
  brand?: StoreBrand | null;
  template?: StoreTemplateId;
  previewLook?: string | null;
  savedLook?: string | null;
  hideFooter?: boolean;
}) {
  return (
    <Suspense fallback={<div className="sf-shell">{children}</div>}>
      <StoreChromeInner brand={brand} template={template} previewLook={previewLook} savedLook={savedLook} hideFooter={hideFooter}>
        {children}
      </StoreChromeInner>
    </Suspense>
  );
}

function StoreChromeInner({
  children,
  brand,
  template: initialTemplate = "1",
  previewLook,
  savedLook,
  hideFooter = false,
}: {
  children: React.ReactNode;
  brand?: StoreBrand | null;
  template?: StoreTemplateId;
  previewLook?: string | null;
  savedLook?: string | null;
  hideFooter?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const look = storeLook(pathname || "/");
  const storePath = storePathname(pathname || "/");
  const accountPage = /^\/account(?:\/|$)/.test(storePath);
  const savedPage = /^\/saved(?:\/|$)/.test(storePath);
  const [live, setLive] = useState<StoreBrand | null>(brand ?? null);
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");
  const [dashboardUrl, setDashboardUrl] = useState("");
  const [chooseHref, setChooseHref] = useState("");
  const [topHeight, setTopHeight] = useState(96);
  const [accountScrolled, setAccountScrolled] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const preview = parseStoreLook(previewLook);
  const chosenLook = parseStoreLook(savedLook) || parseStoreLook(live?.store_look) || parseStoreLook(brand?.store_look);
  const href = (path: string) => storeHref(path, pathname, preview);
  const shop = applyPreviewLook(live ?? brand ?? emptyStoreBrand, preview);
  const template = parseStoreTemplate(shop.store_template || initialTemplate);
  const template2 = template === "2";
  const editorial = isEditorialLook(shop.store_look);
  const catalogLabel =
    shop.store_look === "campus" ? "Courses" : "Catalog";
  const orisis = shop.store_look === "orisis";
  const tuntun = shop.store_look === "tuntun";
  const otutuoma = shop.store_look === "otutuoma";
  const backBar = accountPage || (otutuoma && savedPage);
  const collectionPage = /\/collections(?:\/|$)/.test(pathname || "");
  const supportHref = whatsappHref(shop.phone, `Hello, I need help from ${shop.name}`) || href("/policies/contact-information");
  const [menuOpen, setMenuOpen] = useState(false);
  const [previewLight, setPreviewLight] = useState<boolean | null>(null);
  const savedTheme = shop.theme_mode === "light" || shop.theme_mode === "dark" ? shop.theme_mode : "";
  const theme = preview && previewLight !== null ? (previewLight ? "light" : "dark") : savedTheme;

  const storeHandle = shop.handle || null;

  useEffect(() => {
    if (!preview) {
      setChooseHref("");
      return;
    }
    if (dashboardUrl) {
      setChooseHref(`${dashboardUrl.split("?")[0].replace(/\/$/, "")}/settings/templates?look=${preview}`);
      return;
    }
    const port = window.location.port ? `:${window.location.port}` : "";
    const host = window.location.hostname;
    const local = host === "localhost" || host.endsWith(".localhost") || host === "lvh.me" || host.endsWith(".lvh.me");
    const origin = local ? `${window.location.protocol}//localhost${port}` : window.location.origin;
    setChooseHref(`${origin}/dashboard/settings/templates?look=${preview}`);
  }, [preview, dashboardUrl]);

  useEffect(() => {
    const cacheKey = storeHandle || currentStoreSlug(pathname) || "store";
    const cached = readOfflineCatalog(cacheKey);
    if (cached?.shop) {
      setLive((current) => {
        const base = current ?? emptyStoreBrand;
        return {
          ...base,
          name: cached.shop?.name || base.name,
          handle: cached.shop?.handle || base.handle || storeHandle,
          currency: cached.shop?.currency || base.currency || "NGN",
          brand_color: brand?.brand_color ?? cached.shop?.brand_color ?? base.brand_color,
          logo_url: cached.shop?.logo_url || base.logo_url,
          logo_mode: cached.shop?.logo_mode === "text" || cached.shop?.logo_mode === "image" ? cached.shop.logo_mode : base.logo_mode || "",
          brand_image_url: cached.shop?.brand_image_url || base.brand_image_url || "",
          phone: cached.shop?.phone || base.phone,
          tagline: cached.shop?.tagline || base.tagline,
          description: cached.shop?.description || base.description,
          banner_url: cached.shop?.banner_url || base.banner_url,
          video_url: cached.shop?.video_url || base.video_url,
          video_poster_url: cached.shop?.video_poster_url || base.video_poster_url,
          cta_label: cached.shop?.cta_label || base.cta_label,
          cta_url: cached.shop?.cta_url || base.cta_url,
          hero_style: cached.shop?.hero_style === "promo" ? "promo" : base.hero_style,
          store_template: brand?.store_template || (cached.shop?.store_template === "2" ? "2" : base.store_template),
          store_look: brand?.store_look || cached.shop?.store_look || base.store_look,
          show_featured: cached.shop?.show_featured !== false,
          show_bio: cached.shop?.show_bio !== false,
          show_whatsapp_button: cached.shop?.show_whatsapp_button !== false,
          show_whatsapp_widget: cached.shop?.show_whatsapp_widget === false ? false : cached.shop?.show_whatsapp_widget === true ? true : undefined,
          city: cached.shop?.city ?? base.city,
          email: cached.shop?.email ?? base.email,
          payments: cached.shop?.payments || base.payments,
          pay: cached.shop?.pay || base.pay,
          font: cached.shop?.font || base.font || "",
          orisis_about: cached.shop?.orisis_about || base.orisis_about || "",
          orisis_about_line: cached.shop?.orisis_about_line || base.orisis_about_line || "",
          orisis_work_deck: cached.shop?.orisis_work_deck || base.orisis_work_deck || "",
          orisis_blog_deck: cached.shop?.orisis_blog_deck || base.orisis_blog_deck || "",
          orisis_show_work: cached.shop?.orisis_show_work !== false,
          orisis_show_blog: cached.shop?.orisis_show_blog !== false,
          orisis_show_updates: cached.shop?.orisis_show_updates !== false,
          theme_mode: cached.shop?.theme_mode === "light" || cached.shop?.theme_mode === "dark" ? cached.shop.theme_mode : base.theme_mode || "",
          hide_yangaa_branding: Boolean(cached.shop?.hide_yangaa_branding),
          meta_pixel_id: cached.shop?.meta_pixel_id || base.meta_pixel_id || "",
          tiktok_pixel_id: cached.shop?.tiktok_pixel_id || base.tiktok_pixel_id || "",
          gtm_id: cached.shop?.gtm_id || base.gtm_id || "",
          ...(Object.fromEntries(Object.entries(cached.shop || {}).filter(([key]) => key.startsWith("ukema_"))) as Partial<StoreBrand>),
        };
      });
    }

    void storeFetch("/api/shop/owner-access", undefined, pathname, storeHandle)
      .then((res) => res.json())
      .then((json) => {
        if (json?.owner && json.dashboard_url) setDashboardUrl(String(json.dashboard_url));
        else setDashboardUrl("");
      })
      .catch(() => {
        // Same-origin fallback while cookies settle after signup.
        const host = window.location.hostname;
        const local = host === "localhost" || host.endsWith(".localhost") || host === "lvh.me" || host.endsWith(".lvh.me");
        if (local) {
          const port = window.location.port ? `:${window.location.port}` : "";
          setDashboardUrl(`${window.location.protocol}//localhost${port}/dashboard`);
          return;
        }
        const app = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
        if (app) setDashboardUrl(`${app}/dashboard`);
      });
    function applyCatalog() {
      void storeFetch("/api/shop/catalog", undefined, pathname, storeHandle)
        .then(async (res) => {
          if (!res.ok) throw new Error("offline");
          return res.json();
        })
        .then((json) => {
          if (json.shop) {
            setLive((current) => {
              const base = current ?? emptyStoreBrand;
              return {
                name: json.shop.name || base.name,
                handle: json.shop.handle || base.handle || storeHandle,
                currency: json.shop.currency || "NGN",
                brand_color: json.shop.brand_color,
                logo_url: json.shop.logo_url,
                logo_mode: json.shop.logo_mode === "text" || json.shop.logo_mode === "image" ? json.shop.logo_mode : "",
                brand_image_url: json.shop.brand_image_url || "",
                phone: json.shop.phone || json.shop.whatsapp || base.phone,
                tagline: json.shop.tagline || "",
                description: json.shop.description || "",
                banner_url: json.shop.banner_url || "",
                video_url: json.shop.video_url || "",
                video_poster_url: json.shop.video_poster_url || "",
                cta_label: json.shop.cta_label || "Shop products",
                cta_url: json.shop.cta_url || "#products",
                hero_style: json.shop.hero_style === "promo" ? "promo" : "classic",
                store_template: preview ? base.store_template : json.shop.store_template === "2" ? "2" : "1",
                store_look: preview ? savedLook || base.store_look || "otutuoma" : json.shop.store_look || "otutuoma",
                show_featured: json.shop.show_featured !== false,
                show_bio: json.shop.show_bio !== false,
                show_whatsapp_button: json.shop.show_whatsapp_button !== false,
                show_whatsapp_widget: json.shop.show_whatsapp_widget === false ? false : json.shop.show_whatsapp_widget === true ? true : undefined,
                city: json.shop.city || null,
                email: json.shop.email || null,
                payments: json.shop.payments || base.payments,
                pay: json.shop.pay || base.pay,
                font: json.shop.font || "",
                orisis_about: json.shop.orisis_about || "",
                orisis_about_line: json.shop.orisis_about_line || "",
                orisis_work_deck: json.shop.orisis_work_deck || "",
                orisis_blog_deck: json.shop.orisis_blog_deck || "",
                orisis_show_work: json.shop.orisis_show_work !== false,
                orisis_show_blog: json.shop.orisis_show_blog !== false,
                orisis_show_updates: json.shop.orisis_show_updates !== false,
                theme_mode: json.shop.theme_mode === "light" || json.shop.theme_mode === "dark" ? json.shop.theme_mode : "",
                hide_yangaa_branding: Boolean(json.shop.hide_yangaa_branding),
                meta_pixel_id: json.shop.meta_pixel_id || "",
                tiktok_pixel_id: json.shop.tiktok_pixel_id || "",
                gtm_id: json.shop.gtm_id || "",
                ...(Object.fromEntries(Object.entries(json.shop).filter(([key]) => key.startsWith("ukema_"))) as Partial<StoreBrand>),
              };
            });
            writeOfflineCatalog(cacheKey, {
              savedAt: Date.now(),
              shop: preview
                ? { ...json.shop, store_look: savedLook || json.shop.store_look, store_template: layoutForLook(savedLook, json.shop.store_template) }
                : json.shop,
              products: json.products,
              collections: json.collections,
            });
          }
          // Only surface a hard error when we have no SSR/cached brand to show.
          if (json.error && !brand?.name && !cached?.shop) setError(json.error);
          else setError("");
        })
        .catch(() => {
          if (!brand?.name && !cached?.shop) {
            setError("Could not load this store. Check your connection and try again.");
          } else {
            setError("");
          }
        });
    }
    applyCatalog();
    function onVisible() {
      if (document.visibilityState === "visible") applyCatalog();
    }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", applyCatalog);
    void storeFetch("/api/shop/cart", undefined, pathname, storeHandle)
      .then((res) => res.json())
      .then((json) => setCount((json.lines ?? []).reduce((sum: number, line: { quantity: number }) => sum + line.quantity, 0)))
      .catch(() => undefined);
    function recordVisit() {
      if (readCookieChoice() !== "all") return;
      void storeFetch(
        "/api/shop/visit",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: pathname || "/" }),
        },
        pathname,
        storeHandle,
      ).catch(() => undefined);
    }
    recordVisit();
    window.addEventListener("yangaa:cookies", recordVisit);
    function onCart(event: Event) {
      const next = (event as CustomEvent<{ count?: number }>).detail?.count;
      if (typeof next === "number") setCount(next);
    }
    window.addEventListener("makeit:cart", onCart);
    return () => {
      window.removeEventListener("makeit:cart", onCart);
      window.removeEventListener("yangaa:cookies", recordVisit);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", applyCatalog);
    };
  }, [pathname, storeHandle, brand?.name, preview, savedLook]);

  useEffect(() => {
    const href = storeFontStylesheet(shop.font);
    let link = document.getElementById("sf-store-font") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = "sf-store-font";
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    if (link.getAttribute("href") !== href) link.setAttribute("href", href);
  }, [shop.font]);

  useEffect(() => {
    const node = topRef.current;
    if (!node) return;
    const apply = () => setTopHeight(node.offsetHeight);
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => observer.disconnect();
  }, [shop.name, template2, look, accountScrolled]);

  useEffect(() => {
    if (!backBar) {
      setAccountScrolled(false);
      return;
    }
    const onScroll = () => setAccountScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [backBar]);

  const copy = brandCopy(shop);
  const payMethods = checkoutMethods(
    shop.payments.map(normalizeMethod).filter(Boolean) as PaymentMethodId[],
    shop.pay,
  );
  const shownPay = payMethods;
  const yangaaHome = (process.env.NEXT_PUBLIC_APP_URL || "https://www.yangaa.store").replace(/\/$/, "");

  return (
    <div
      className={`store-app is-store-${shop.store_look || "otutuoma"}${theme === "light" ? " is-light" : ""}${theme === "dark" ? " is-dark" : ""}${collectionPage ? " is-collect" : ""}${template2 ? ` is-template-2 is-look-${look}` : ""}`}
      style={{
        ...themeVars(shop.brand_color),
        ...lookThemeVars(shop.store_look),
        ...(theme === "light" ? LIGHT_SURFACE : theme === "dark" ? DARK_SURFACE : {}),
        ["--sf-top" as string]: `${topHeight}px`,
        ...(fontStack(shop.font) ? { ["--sf-font" as string]: fontStack(shop.font) } : {}),
      }}
    >
      <MetaPixel pixelId={shop.meta_pixel_id} tiktokPixelId={shop.tiktok_pixel_id} gtmId={shop.gtm_id} />
      <div ref={topRef} className="sf-topbar">
      {preview ? (
        <div className="sf-preview-bar flex flex-wrap items-center justify-center gap-3 bg-[#1d2433] px-4 py-2 text-center text-[13px] text-white">
          {chosenLook === preview ? (
            <span>This is your current template: {lookName(preview)}.</span>
          ) : (
            <>
              <span>Previewing {lookName(preview)}. This look stays private until you choose it.</span>
              {chooseHref ? (
                <a href={chooseHref} className="sf-preview-choose rounded-full bg-white px-3 py-1 text-[12px] font-semibold">
                  Use this template
                </a>
              ) : null}
            </>
          )}
          <span className="sf-preview-mode" role="group" aria-label="Appearance">
            <button type="button" aria-pressed={theme !== "light"} onClick={() => setPreviewLight(false)}>
              Dark
            </button>
            <button type="button" aria-pressed={theme === "light"} onClick={() => setPreviewLight(true)}>
              Light
            </button>
          </span>
        </div>
      ) : null}
      {backBar ? (
        <header className="sf-header sf-account-bar">
          <button
            type="button"
            className={`sf-look-back${accountScrolled ? " is-compact" : ""}`}
            aria-label="Back to home"
            onClick={() => router.push(href("/"))}
          >
            <BackIcon />
            {accountScrolled ? null : <span>Back to home</span>}
          </button>
        </header>
      ) : (
      <>
      {editorial ? null : <AnnouncementBar brand={shop} />}
      <header className={orisis ? "uk-top-slot" : "sf-header"}>
        {orisis ? (
          <OrisisBar name={shop.name} logoUrl={shop.logo_url} logoMode={shop.logo_mode} />
        ) : editorial ? (
          <>
            <div className="fr-header-inner">
              <button type="button" className="fr-menu-btn" aria-label="Site navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
                <StoreGlyph name="menu" />
              </button>
              <Link href={href("/")} className="fr-store-name">
                {shop.name.trim()}
              </Link>
              <nav className="fr-nav" aria-label="Primary">
                <Link href={href("/")}>Home</Link>
                <Link href={href("/collections/all")}>{catalogLabel}</Link>
                <Link href={href("/policies/contact-information")}>Contact</Link>
              </nav>
              <div className="fr-header-actions">
                {dashboardUrl ? (
                  <a href={dashboardUrl} className="sf-dash-link" aria-label="Dashboard">
                    Dashboard
                  </a>
                ) : null}
                <Link href={href("/search")} className="fr-icon-btn" aria-label="Search">
                  <StoreGlyph name="search" />
                </Link>
                <Link href={href("/account/login?next=/account")} className="fr-icon-btn" aria-label="Account">
                  <StoreGlyph name="user" />
                </Link>
                <Link href={href("/cart")} className="fr-icon-btn sf-cart-btn" aria-label="Cart">
                  <StoreGlyph name="bag" />
                  {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
                </Link>
              </div>
            </div>
            {menuOpen ? (
              <nav className="fr-drawer" aria-label="Site navigation">
                <Link href={href("/")} onClick={() => setMenuOpen(false)}>
                  Home
                </Link>
                <Link href={href("/collections/all")} onClick={() => setMenuOpen(false)}>
                  {catalogLabel}
                </Link>
                <Link href={href("/search")} onClick={() => setMenuOpen(false)}>
                  Search
                </Link>
                <Link href={href("/policies/contact-information")} onClick={() => setMenuOpen(false)}>
                  Contact
                </Link>
              </nav>
            ) : null}
          </>
        ) : (
        <div className="sf-header-inner">
          <Link href={href("/")} className="sf-brand">
            {shop.logo_url ? (
              <img src={shop.logo_url} alt={shop.name} className="sf-logo" />
            ) : (
              <span className="sf-logo-initial" aria-hidden="true">
                {storeInitial(shop.name)}
              </span>
            )}
            <span className="sf-store-name">{shop.name}</span>
          </Link>
          <div className="sf-header-actions">
            {tuntun ? (
              <>
                {shop.show_whatsapp_button !== false ? (
                <a
                  href={supportHref}
                  className="sf-icon-btn"
                  aria-label="Support"
                  {...(supportHref.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <SupportMark />
                </a>
                ) : null}
                <Link href={href("/cart")} className="sf-icon-btn sf-cart-btn" aria-label="Cart">
                  <StoreGlyph name="cart" />
                  {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
                </Link>
              </>
            ) : (
              <>
                {dashboardUrl ? (
                  <a href={dashboardUrl} className="sf-dash-link" aria-label="Dashboard">
                    Dashboard
                  </a>
                ) : null}
                <Link href={href("/account/login?next=/account")} className="sf-icon-btn" aria-label="Account">
                  <StoreGlyph name="user" />
                </Link>
                <Link href={href("/saved")} className="sf-icon-btn" aria-label="Saved">
                  <StoreGlyph name="heart" />
                </Link>
                <Link href={href("/cart")} className="sf-icon-btn sf-cart-btn" aria-label="Cart">
                  <StoreGlyph name="bag" />
                  {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
                </Link>
              </>
            )}
          </div>
        </div>
        )}
      </header>
      </>
      )}
      </div>
      <div className="sf-shell">
      {error ? (
        <p className="sf-error" style={{ minHeight: 0, padding: "12px 16px" }}>
          {error}{" "}
          <button type="button" className="sf-link" onClick={() => window.location.reload()}>
            Try again
          </button>
        </p>
      ) : null}
      <div className="sf-main">{children}</div>
      {hideFooter || look !== "home" ? null : orisis ? (
        <OrisisFooter name={shop.name} brand={shop} />
      ) : editorial ? (
        <footer className="sf-footer">
          <div className="fr-footer-panel">
            {shop.banner_url ? <img src={shop.banner_url} alt="" className="fr-footer-media" /> : null}
            <div className="fr-footer-body">
              <div className="fr-footer-top">
                <div className="fr-footer-brand">
                  <Link href={href("/")} className="fr-store-name">
                    {shop.name.trim()}
                  </Link>
                  <p>{copy.tagline}</p>
                </div>
                <div className="fr-footer-menus">
                  <nav aria-label="Shop">
                    <strong>Shop</strong>
                    <Link href={href("/collections/all")}>{catalogLabel}</Link>
                    <Link href={href("/search")}>Search</Link>
                    <Link href={href("/cart")}>Cart</Link>
                  </nav>
                  <nav aria-label="Help">
                    <strong>Help</strong>
                    <Link href={href("/policies/contact-information")}>Contact</Link>
                    <Link href={href("/policies/shipping-policy")}>Delivery</Link>
                    <Link href={href("/policies/refund-policy")}>Returns</Link>
                  </nav>
                  <nav aria-label="Policies">
                    <strong>Policies</strong>
                    <Link href={href("/policies/privacy-policy")}>Privacy</Link>
                    <Link href={href("/policies/terms-of-service")}>Terms</Link>
                    <Link href={href("/policies/cookie-policy")}>Cookies</Link>
                    <Link href={href("/policies/legal-notice")}>Legal</Link>
                  </nav>
                </div>
              </div>
              <div className="fr-footer-bottom">
                <p>
                  © {new Date().getFullYear()} {shop.name.trim()}
                </p>
                <p>{shownPay.map((id) => paymentLabel(id)).join(" · ")}</p>
                {shop.hide_yangaa_branding ? null : (
                  <a className="sf-footer-yangaa" href={yangaaHome}>
                    <MakeitMark />
                    Made with Yangaa
                  </a>
                )}
              </div>
            </div>
          </div>
        </footer>
      ) : tuntun || otutuoma ? (
      <footer className="sf-footer sf-foot-tidy">
        <div className="sf-foot-grid">
          <div className="sf-footer-brand">
            <Link href={href("/")} className="sf-brand">
              {shop.logo_url ? (
                <img src={shop.logo_url} alt="" className="sf-logo" />
              ) : (
                <span className="sf-logo-initial" aria-hidden="true">
                  {storeInitial(shop.name)}
                </span>
              )}
              <span className="sf-store-name">{shop.name}</span>
            </Link>
            <p className="sf-footer-tagline">{copy.tagline}</p>
            <p className="sf-footer-note"><FootIcon kind="delivery" />{DEFAULT_DELIVERY}</p>
          </div>
          <nav aria-label="Help">
            <strong>Help</strong>
            <Link href={href("/policies/contact-information")}>Contact</Link>
            <Link href={href("/policies/shipping-policy")}>Delivery</Link>
            <Link href={href("/policies/refund-policy")}>Returns</Link>
          </nav>
          <nav aria-label="Policies">
            <strong>Policies</strong>
            <Link href={href("/policies/privacy-policy")}>Privacy</Link>
            <Link href={href("/policies/terms-of-service")}>Terms</Link>
            <Link href={href("/policies/cookie-policy")}>Cookies</Link>
            <Link href={href("/policies/legal-notice")}>Legal</Link>
          </nav>
        </div>
        <div className="sf-footer-bottom">
          <ul className="sf-footer-logos">
            {shownPay.map((id) => (
              <li key={id}>
                <PayLogo id={id} />
                <span>{paymentLabel(id)}</span>
              </li>
            ))}
          </ul>
          <p>© {new Date().getFullYear()} {shop.name}</p>
          {shop.hide_yangaa_branding ? null : (
            <a className="sf-footer-yangaa" href={yangaaHome}>
              <MakeitMark />
              Made with Yangaa
            </a>
          )}
        </div>
      </footer>
      ) : (
      <footer className="sf-footer">
        <div className="sf-footer-top">
          <div className="sf-footer-brand">
            <Link href={href("/")} className="sf-brand">
              {shop.logo_url ? (
                <img src={shop.logo_url} alt="" className="sf-logo" />
              ) : (
                <span className="sf-logo-initial" aria-hidden="true">
                  {storeInitial(shop.name)}
                </span>
              )}
              <span className="sf-store-name">{shop.name}</span>
            </Link>
            <p className="sf-footer-tagline">{copy.tagline}</p>
          </div>

          <nav className="sf-footer-links" aria-label="Policies">
            <Link href={href("/policies/refund-policy")}><FootIcon kind="returns" />Returns</Link>
            <Link href={href("/policies/privacy-policy")}><FootIcon kind="privacy" />Privacy</Link>
            <Link href={href("/policies/terms-of-service")}><FootIcon kind="terms" />Terms</Link>
            <Link href={href("/policies/shipping-policy")}><FootIcon kind="delivery" />Delivery</Link>
            <Link href={href("/policies/contact-information")}><FootIcon kind="contact" />Contact</Link>
            <Link href={href("/policies/cookie-policy")}><FootIcon kind="privacy" />Cookies</Link>
            <Link href={href("/policies/legal-notice")}><FootIcon kind="legal" />Legal</Link>
          </nav>
        </div>
        <div className="sf-footer-meta">
          <ul className="sf-footer-logos">
            {shownPay.map((id) => (
              <li key={id}>
                <PayLogo id={id} />
                <span>{paymentLabel(id)}</span>
              </li>
            ))}
          </ul>
          <p><FootIcon kind="delivery" />{DEFAULT_DELIVERY}</p>
        </div>
        <div className="sf-footer-bottom">
          <p>© {new Date().getFullYear()} {shop.name}</p>
          {shop.hide_yangaa_branding ? null : (
            <a className="sf-footer-yangaa" href={yangaaHome}>
              <MakeitMark />
              Made with Yangaa
            </a>
          )}
        </div>
      </footer>
      )}
      </div>
      {hideFooter || accountPage ? null : template2 && look === "home" ? (
      <nav className="sf-float-nav" aria-label="Store">
        <Link href={href("/")} className={`sf-float-home${isStoreTabActive("/", pathname) ? " is-on" : ""}`}>
          <StoreGlyph name="home" />
          Home
        </Link>
        <Link href={href("/cart")} className={`sf-float-icon sf-cart-btn${isStoreTabActive("/cart", pathname) ? " is-on" : ""}`} aria-label="Cart">
          <StoreGlyph name="bag" />
          {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
        </Link>
        <Link href={href("/saved")} className={`sf-float-icon${isStoreTabActive("/saved", pathname) ? " is-on" : ""}`} aria-label="Saved">
          <StoreGlyph name="heart" />
        </Link>
        <Link href={href("/account/login?next=/account")} className={`sf-float-icon${isStoreTabActive("/account", pathname) ? " is-on" : ""}`} aria-label="Account">
          <StoreGlyph name="user" />
        </Link>
      </nav>
      ) : (
      <nav className="sf-tabbar" aria-label="Store">
        <Link href={href("/")} className={isStoreTabActive("/", pathname) ? "is-on" : ""}>
          <StoreGlyph name="home" />
          Home
        </Link>
        <Link href={href("/saved")} className={isStoreTabActive("/saved", pathname) ? "is-on" : ""}>
          <StoreGlyph name="heart" />
          Saved
        </Link>
        <Link href={href("/cart")} className={`sf-cart-btn${isStoreTabActive("/cart", pathname) ? " is-on" : ""}`}>
          <StoreGlyph name={tuntun ? "cart" : "bag"} />
          {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
          Cart
        </Link>
        <Link href={href("/account/login?next=/account")} className={isStoreTabActive("/account", pathname) ? "is-on" : ""}>
          <StoreGlyph name="user" />
          Account
        </Link>
      </nav>
      )}
      {whatsappWidgetOn(shop) ? <WhatsAppWidget phone={shop.phone} storeName={shop.name} /> : null}
    </div>
  );
}

function whatsappWidgetOn(shop: StoreBrand) {
  if (shop.show_whatsapp_widget === false) return false;
  if (shop.show_whatsapp_widget === true) return true;
  return shop.store_look !== "orisis";
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M15 5 8 12l7 7" />
    </svg>
  );
}

function SupportMark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
      <rect x="2.5" y="13" width="4.2" height="6.5" rx="1.4" />
      <rect x="17.3" y="13" width="4.2" height="6.5" rx="1.4" />
    </svg>
  );
}

function FootIcon({ kind }: { kind: "returns" | "privacy" | "terms" | "delivery" | "contact" | "legal" }) {
  const common = {
    viewBox: "0 0 24 24",
    width: 14,
    height: 14,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: "sf-foot-icon",
  };
  if (kind === "returns") {
    return (
      <svg {...common}>
        <path d="M8 8H5.5V5.5" />
        <path d="M5.8 8A7 7 0 1 1 5 12" />
      </svg>
    );
  }
  if (kind === "privacy") {
    return (
      <svg {...common}>
        <path d="M12 3.5 19 6.2v5.3c0 4.2-2.8 7.2-7 8.9-4.2-1.7-7-4.7-7-8.9V6.2L12 3.5Z" />
      </svg>
    );
  }
  if (kind === "terms") {
    return (
      <svg {...common}>
        <path d="M7 3.5h7l4 4V20H7V3.5Z" />
        <path d="M14 3.5V8h4M9.5 12h5M9.5 15.5h5" />
      </svg>
    );
  }
  if (kind === "delivery") {
    return (
      <svg {...common}>
        <path d="M3 7.5h10v8H3v-8Z" />
        <path d="M13 10.5h4.2L20 13.2V15.5h-7V10.5Z" />
        <path d="M7 18.2a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6ZM17 18.2a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z" />
      </svg>
    );
  }
  if (kind === "contact") {
    return (
      <svg {...common}>
        <path d="M6.5 4.5h11v15h-11v-15Z" />
        <path d="M9 8h6M9 11.5h6M9 15h3.5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3.5v17" />
      <path d="M12 6.5 6 9.2l6 2.6 6-2.6-6-2.7Z" />
      <path d="M8 19.5h8" />
    </svg>
  );
}

function PayLogo({ id }: { id: PaymentMethodId }) {
  const tone = id === "cash" ? "cash" : id === "transfer" ? "bank" : id === "link" ? "link" : "card";
  return (
    <span className={`sf-pay-logo is-${tone}`} aria-hidden="true">
      {tone === "bank" ? (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="currentColor" d="M12 4 4 8.5h16L12 4Zm-6 6h2.2v5H6v-5Zm4.9 0h2.2v5h-2.2v-5ZM16 10h2.2v5H16v-5ZM4 17.5h16V20H4v-2.5Z" />
        </svg>
      ) : tone === "cash" ? (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="currentColor" d="M4 7.5h16v9H4v-9Zm8 7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM6 10.2h1.4V9H6v1.2Zm10.6 4.8H18V16h-1.4v-1Z" />
        </svg>
      ) : tone === "link" ? (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="none" stroke="currentColor" strokeWidth="2" d="M10 13a4 4 0 0 0 6 0l2-2a4 4 0 0 0-6-6l-1 1" />
          <path fill="none" stroke="currentColor" strokeWidth="2" d="M14 11a4 4 0 0 0-6 0l-2 2a4 4 0 0 0 6 6l1-1" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="currentColor" d="M3.5 7.5h17v9h-17v-9Zm0 2.8h17V10h-17v.3Z" />
        </svg>
      )}
    </span>
  );
}
