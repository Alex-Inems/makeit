"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BrandColorPicker } from "@/components/admin/brand-color-picker";
import { ImageUpload } from "@/components/admin/image-upload";
import { TemplateThumb } from "@/components/admin/template-thumb";
import { STORE_LOOKS, layoutForLook, parseStoreLook } from "@/lib/storefront/templates";
import { storefrontPath } from "@/lib/shop/url";

function previewHrefFor(storeUrl: string, look: string) {
  if (!/^https?:\/\//.test(storeUrl)) return "";
  const url = new URL(storeUrl);
  url.searchParams.set("preview_template", look);
  return url.toString();
}

type Tab = "templates" | "brand" | "layout" | "style";

export default function Page() {
  const [tab, setTab] = useState<Tab>("templates");
  const [filter, setFilter] = useState<"all" | "physical">("all");
  const [look, setLook] = useState("tuntun");
  const [savedLook, setSavedLook] = useState("tuntun");
  const [ready, setReady] = useState(false);
  const [logo, setLogo] = useState("");
  const [banner, setBanner] = useState("");
  const [brandImage, setBrandImage] = useState("");
  const [logoMode, setLogoMode] = useState<"text" | "image">("image");
  const [showFeatured, setShowFeatured] = useState(true);
  const [showBio, setShowBio] = useState(true);
  const [color, setColor] = useState("#E87B45");
  const [hideBrand, setHideBrand] = useState(false);
  const [aboutBody, setAboutBody] = useState("");
  const [aboutLine, setAboutLine] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [workDeck, setWorkDeck] = useState("");
  const [blogDeck, setBlogDeck] = useState("");
  const [themeMode, setThemeMode] = useState<"" | "light" | "dark">("");
  const [socials, setSocials] = useState({ youtube: "", instagram: "", tiktok: "", x: "", linkedin: "" });
  const [storeUrl, setStoreUrl] = useState("/");
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const picked = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("tab");
    if (next === "brand" || next === "layout" || next === "style") setTab(next);
    const chosen = parseStoreLook(params.get("look"));
    if (chosen) setLook(chosen);
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => {
        const brand = (json.settings?.brand || {}) as Record<string, string | boolean>;
        const liveLook = String(brand.store_look || "tuntun");
        setSavedLook(liveLook);
        if (!chosen && !picked.current) setLook(liveLook);
        setLogo(String(json.shop?.logo_url || ""));
        setBanner(String(brand.banner_url || ""));
        setBrandImage(String(brand.brand_image_url || json.shop?.logo_url || ""));
        setLogoMode(brand.logo_mode === "text" ? "text" : "image");
        setShowFeatured(brand.show_featured !== false);
        setShowBio(brand.show_bio !== false);
        setColor(String(json.shop?.brand_color || "#E87B45"));
        setHideBrand(Boolean(brand.hide_yangaa_branding));
        setAboutBody(String(brand.orisis_about || ""));
        setAboutLine(String(brand.orisis_about_line || ""));
        setTagline(String(brand.tagline || ""));
        setDescription(String(brand.description || ""));
        setWorkDeck(String(brand.orisis_work_deck || ""));
        setBlogDeck(String(brand.orisis_blog_deck || ""));
        setThemeMode(brand.theme_mode === "light" || brand.theme_mode === "dark" ? brand.theme_mode : "");
        setSocials({
          youtube: String(brand.ukema_youtube || ""),
          instagram: String(brand.ukema_instagram || ""),
          tiktok: String(brand.ukema_tiktok || ""),
          x: String(brand.ukema_x || ""),
          linkedin: String(brand.ukema_linkedin || ""),
        });
        if (json.shop) setStoreUrl(storefrontPath(json.shop));
        setReady(true);
        if (chosen && chosen !== liveLook) {
          void fetch("/api/shop/settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              settings: {
                brand: {
                  ...((json.settings?.brand as object) || {}),
                  store_look: chosen,
                  store_template: layoutForLook(chosen),
                },
              },
            }),
          }).then((res) => {
            if (res.ok) {
              setSavedLook(chosen);
              setSaved("Saved");
            }
          });
        } else if (chosen) {
          setSavedLook(chosen);
        }
      })
      .catch(() => undefined);
  }, []);

  const looks = useMemo(() => STORE_LOOKS.filter((item) => (filter === "physical" ? item.physical : true)), [filter]);

  async function save(extra: Record<string, unknown> = {}, lookOverride?: string) {
    const nextLook = lookOverride || look;
    setError("");
    setSaved("");
    const res = await fetch("/api/shop/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shop: { logo_url: logo, brand_color: color },
        settings: {
          brand: {
            store_look: nextLook,
            store_template: layoutForLook(nextLook),
            banner_url: banner,
            brand_image_url: brandImage,
            logo_mode: logoMode,
            show_featured: showFeatured,
            show_bio: showBio,
            hide_yangaa_branding: hideBrand,
            ...(themeMode === "light" || themeMode === "dark" ? { theme_mode: themeMode } : {}),
            ...extra,
          },
        },
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(String(json.error || "Could not save"));
      return false;
    }
    setLook(nextLook);
    setSavedLook(nextLook);
    setSaved("Saved");
    return true;
  }

  async function chooseLook(id: string) {
    if (!ready) return;
    picked.current = true;
    setLook(id);
    await save({}, id);
  }

  return (
    <div>
      <p className="text-[13px] text-[#667085]">Settings / Store / Store Design Settings</p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Store Design Settings</h1>
          <p className="mt-2 max-w-3xl text-[15px] text-[#667085]">
            You can customize your store&apos;s brand color and logo. More branding and design options coming soon.
          </p>
        </div>
        {/^https?:\/\//.test(storeUrl) ? (
          <a
            href={storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-full border border-[#ece7f2] bg-white px-4 text-[14px] font-medium"
          >
            Preview Store
          </a>
        ) : (
          <span className="inline-flex h-11 items-center rounded-full border border-[#ece7f2] bg-white px-4 text-[14px] font-medium text-[#667085]">
            Preview Store
          </span>
        )}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {(
          [
            ["templates", "Templates"],
            ["brand", "Brand Profile"],
            ["layout", "Layout & Section"],
            ["style", "Visual Style"],
          ] as Array<[Tab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-[14px] ${tab === id ? "bg-[#ff751f] text-white" : "border border-[#ece7f2] bg-white"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {saved ? <p className="mt-3 text-[13px] text-[#1b5e20]">{saved}</p> : null}
      {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}

      {tab === "templates" ? (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold">Choose Your Template</h2>
              <p className="mt-1 text-[14px] text-[#667085]">
                Select a template that best suits your store&apos;s style. You can customize colors and sections in the next steps.
              </p>
            </div>
            <button type="button" className="h-11 rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white" onClick={() => void save()}>
              Update Template
            </button>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setFilter("all")} className={`rounded-full px-4 py-2 text-[14px] ${filter === "all" ? "bg-[#1d2433] text-white" : "border border-[#ece7f2]"}`}>
              All Templates
            </button>
            <button
              type="button"
              onClick={() => setFilter("physical")}
              className={`rounded-full px-4 py-2 text-[14px] ${filter === "physical" ? "bg-[#1d2433] text-white" : "border border-[#ece7f2]"}`}
            >
              Physical Products
            </button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {looks.map((item) => {
              const selected = look === item.id;
              const previewHref = previewHrefFor(storeUrl, item.id);
              return (
                <article key={item.id} className="flex flex-col gap-2">
                  <div
                    className={`group relative aspect-[4/3] w-full overflow-hidden rounded-xl border bg-[#faf8fb] ${
                      selected ? "border-[#ff751f] ring-2 ring-[#ff751f]" : "border-[#ece7f2]"
                    }`}
                  >
                    <button
                      type="button"
                      className="absolute inset-0"
                      title={item.name}
                      onClick={() => {
                        void chooseLook(item.id);
                      }}
                    >
                      <TemplateThumb id={item.id} name={item.name} />
                    </button>
                    <span className="pointer-events-none absolute inset-0 bg-black/0 opacity-0 transition-opacity group-hover:bg-black/10 group-hover:opacity-100" />
                    {previewHref ? (
                      <a
                        href={previewHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#1d2433] shadow-sm"
                      >
                        Preview
                      </a>
                    ) : null}
                    {selected ? (
                      <span className="absolute left-2 top-2 rounded-full bg-[#ff751f] px-2 py-0.5 text-[11px] font-semibold text-white">
                        Selected
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14px] font-medium text-[#1d2433]">{item.name}</p>
                    <div className="flex items-center gap-3">
                      {previewHref ? (
                        <a
                          href={previewHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13px] font-medium text-[#ff751f]"
                        >
                          Preview
                        </a>
                      ) : (
                        <span className="text-[13px] font-medium text-[#98a2b3]">Preview</span>
                      )}
                      {selected && savedLook === item.id ? (
                        <span className="text-[13px] font-semibold text-[#1b5e20]">On your store</span>
                      ) : selected ? (
                        <span className="text-[13px] font-medium text-[#667085]">Saving…</span>
                      ) : (
                        <button
                          type="button"
                          className="text-[13px] font-medium text-[#667085]"
                          onClick={() => {
                            void chooseLook(item.id);
                          }}
                        >
                          Choose
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {tab === "brand" ? (
        <section className="mt-6 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[20px] font-semibold">Brand Assets</h2>
          <p className="text-[14px] text-[#667085]">Upload your logo, profile image, and cover banner to establish your brand identity</p>
          <h3 className="text-[16px] font-semibold">Brand Logo</h3>
          <p className="text-[13px] text-[#667085]">
            Small brand text or logo in the top corner of your store. Text preferred. Image uploads: 14 x 25 pixels (adjusted to fit). Maximum Allowed File Size: 2MB
          </p>
          <div className="flex gap-4 text-[14px]">
            <label className="flex items-center gap-2">
              <input type="radio" checked={logoMode === "text"} onChange={() => setLogoMode("text")} /> Logo Text
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={logoMode === "image"} onChange={() => setLogoMode("image")} /> Logo Image
            </label>
          </div>
          <ImageUpload label="Brand Logo" hint="Click to select file from File Manager Or upload new file" value={logo} kind="logo" onUrl={setLogo} />
          <h3 className="text-[16px] font-semibold">Store Brand Image</h3>
          <p className="text-[13px] text-[#667085]">
            Large circular brand image on your store page alongside your store name and description. Maximum Allowed File Size: 2MB
          </p>
          <ImageUpload label="Store Brand Image" hint="Click to select file from File Manager Or upload new file" value={brandImage} kind="logo" onUrl={setBrandImage} />
          <h3 className="text-[16px] font-semibold">Store Hero Banner (Optional)</h3>
          <p className="text-[13px] text-[#667085]">
            Full-width header image that displays at the top of your store page. Only available on store templates that support banners. Recommended size: 1440 x 450 pixels (rectangular).
          </p>
          <ImageUpload label="Store Hero Banner" hint="Click to select file from File Manager Or upload new file" value={banner} kind="banner" onUrl={setBanner} />
          <button type="button" className="h-11 rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white" onClick={() => void save()}>
            Update
          </button>
        </section>
      ) : null}

      {tab === "layout" ? (
        <section className="mt-6 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
          {look === "orisis" ? (
            <>
              <h2 className="text-[20px] font-semibold">Orisis</h2>
              <p className="text-[14px] text-[#667085]">These fields are only for this template. Empty boxes keep the line already on the page. Who is and Hey, I’m stay tied to the store name.</p>
              <label className="block text-[14px] font-medium">
                Title
                <input className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[14px] font-normal" value={tagline} placeholder="Writing, ideas, and the work." onChange={(event) => setTagline(event.target.value)} />
              </label>
              <label className="block text-[14px] font-medium">
                Subtext
                <textarea className="mt-1 min-h-20 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal" value={description} placeholder="The line under the title." onChange={(event) => setDescription(event.target.value)} />
              </label>
              <label className="block text-[14px] font-medium">
                Under The work
                <textarea className="mt-1 min-h-20 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal" value={workDeck} placeholder="Tools, files, and courses from your store." onChange={(event) => setWorkDeck(event.target.value)} />
              </label>
              <label className="block text-[14px] font-medium">
                Under Explore your curiosity
                <textarea className="mt-1 min-h-20 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal" value={blogDeck} placeholder="Longer notes from the journal." onChange={(event) => setBlogDeck(event.target.value)} />
              </label>
              <label className="block text-[14px] font-medium">
                Under Who is
                <input className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[14px] font-normal" value={aboutLine} placeholder="A shop with a point of view." onChange={(event) => setAboutLine(event.target.value)} />
              </label>
              <label className="block text-[14px] font-medium">
                About me
                <textarea
                  className="mt-1 min-h-36 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal"
                  value={aboutBody}
                  placeholder="One paragraph per line."
                  onChange={(event) => setAboutBody(event.target.value)}
                />
              </label>
            </>
          ) : null}
          {look === "orisis" || look === "ukema" ? (
            <>
              <h2 className="text-[20px] font-semibold">{look === "ukema" ? "Ukema" : "Social links"}</h2>
              <p className="text-[14px] text-[#667085]">Shown with the photo and again at the bottom. Leave a blank one out.</p>
              {(
                [
                  ["youtube", "YouTube"],
                  ["instagram", "Instagram"],
                  ["x", "X"],
                  ["linkedin", "LinkedIn"],
                  ["tiktok", "TikTok"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block text-[14px] font-medium">
                  {label}
                  <input
                    className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[14px] font-normal"
                    value={socials[key]}
                    placeholder="https://"
                    onChange={(event) => setSocials({ ...socials, [key]: event.target.value })}
                  />
                </label>
              ))}
            </>
          ) : null}
          <h2 className="text-[20px] font-semibold">Section Visibility</h2>
          <p className="text-[14px] text-[#667085]">Show or hide sections on your storefront</p>
          <label className="flex items-start gap-2 text-[14px]">
            <input type="checkbox" checked={showFeatured} onChange={(event) => setShowFeatured(event.target.checked)} className="mt-1" />
            <span>
              <span className="font-medium">Featured Products</span>
              <span className="block text-[13px] text-[#667085]">Display your featured products section</span>
            </span>
          </label>
          <label className="flex items-start gap-2 text-[14px]">
            <input type="checkbox" checked={showBio} onChange={(event) => setShowBio(event.target.checked)} className="mt-1" />
            <span>
              <span className="font-medium">Bio/ Description</span>
              <span className="block text-[13px] text-[#667085]">Display your bio / description</span>
            </span>
          </label>
          <button
            type="button"
            className="h-11 rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white"
            onClick={() => {
              const links = {
                ukema_youtube: socials.youtube.trim(),
                ukema_instagram: socials.instagram.trim(),
                ukema_tiktok: socials.tiktok.trim(),
                ukema_x: socials.x.trim(),
                ukema_linkedin: socials.linkedin.trim(),
              };
              void save(
                look === "orisis"
                  ? {
                      ...links,
                      tagline: tagline.trim(),
                      description: description.trim(),
                      orisis_work_deck: workDeck.trim(),
                      orisis_blog_deck: blogDeck.trim(),
                      orisis_about_line: aboutLine.trim(),
                      orisis_about: aboutBody.trim(),
                    }
                  : look === "ukema"
                    ? links
                    : {},
              );
            }}
          >
            Update
          </button>
        </section>
      ) : null}

      {tab === "style" ? (
        <section className="mt-6 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[20px] font-semibold">Color Pallete</h2>
          <p className="text-[14px] text-[#667085]">Define your brand colors and visual style. Light or dark applies to every template.</p>
          <div>
            <p className="text-[14px] font-medium">Appearance</p>
            <div className="mt-2 flex gap-2">
              <button type="button" className={`h-10 rounded-full px-4 text-[14px] ${themeMode === "dark" ? "bg-[#1d2433] text-white" : "border border-[#ece7f2]"}`} onClick={() => setThemeMode("dark")}>
                Dark
              </button>
              <button type="button" className={`h-10 rounded-full px-4 text-[14px] ${themeMode === "light" ? "bg-[#ff751f] text-white" : "border border-[#ece7f2]"}`} onClick={() => setThemeMode("light")}>
                Light
              </button>
            </div>
          </div>
          <div>
            <p className="text-[14px] font-medium">Primary Color</p>
            <div className="mt-2">
              <BrandColorPicker value={color} onChange={setColor} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" checked={hideBrand} onChange={(event) => setHideBrand(event.target.checked)} />
            Yangaa Branding Hide &quot;Powered by Yangaa&quot; branding
          </label>
          <button type="button" className="h-11 rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white" onClick={() => void save()}>
            Update
          </button>
        </section>
      ) : null}
    </div>
  );
}
