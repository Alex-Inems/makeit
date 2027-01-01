"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BrandColorPicker } from "@/components/admin/brand-color-picker";
import { ImageUpload } from "@/components/admin/image-upload";
import { JournalEditor } from "@/components/admin/journal-editor";
import { TemplateThumb } from "@/components/admin/template-thumb";
import { CAMPUS_FAQ, campusFaq, campusLines, defaultCampusBio, type CampusFaqItem } from "@/lib/storefront/campus-copy";
import { STORE_LOOKS, layoutForLook, parseStoreLook } from "@/lib/storefront/templates";
import { storefrontPath } from "@/lib/shop/url";

function widgetShown(brand: Record<string, string | boolean>) {
  if (brand.show_whatsapp_widget === false) return false;
  if (brand.show_whatsapp_widget === true) return true;
  const look = String(brand.store_look || "otutuoma");
  return look !== "orisis";
}

function cornerText(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  return words[0] || "Your store";
}

function holdOpen(ms: number) {
  const started = Date.now();
  return () => {
    const wait = ms - (Date.now() - started);
    return wait > 0 ? new Promise((resolve) => setTimeout(resolve, wait)) : Promise.resolve();
  };
}

function previewHrefFor(storeUrl: string, look: string) {
  if (!/^https?:\/\//.test(storeUrl)) return "";
  const url = new URL(storeUrl);
  url.searchParams.set("preview_template", look);
  return url.toString();
}

type Tab = "templates" | "brand" | "layout" | "style";

function SectionSwitch({ title, help, checked, onChange }: { title: string; help: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#ece7f2] bg-[#faf8fb] px-4 py-4">
      <span>
        <span className="block text-[16px] font-semibold text-[#1d2433]">{title}</span>
        <span className="mt-1 block text-[15px] font-normal leading-6 text-[#667085]">{help}</span>
      </span>
      <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#ff751f]" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function Field({ label, help, children }: { label: string; help: string; children: ReactNode }) {
  return (
    <label className="block text-[14px] font-medium">
      {label}
      <span className="mt-0.5 block text-[13px] font-normal leading-5 text-[#667085]">{help}</span>
      {children}
    </label>
  );
}

export default function Page() {
  const [tab, setTab] = useState<Tab>("templates");
  const [filter, setFilter] = useState<"all" | "physical">("all");
  const [look, setLook] = useState("otutuoma");
  const [savedLook, setSavedLook] = useState("otutuoma");
  const [ready, setReady] = useState(false);
  const [logo, setLogo] = useState("");
  const [banner, setBanner] = useState("");
  const [brandImage, setBrandImage] = useState("");
  const [logoMode, setLogoMode] = useState<"text" | "image">("image");
  const [showFeatured, setShowFeatured] = useState(true);
  const [showBio, setShowBio] = useState(true);
  const [showWork, setShowWork] = useState(true);
  const [showBlog, setShowBlog] = useState(true);
  const [showUpdates, setShowUpdates] = useState(true);
  const [showWhatsapp, setShowWhatsapp] = useState(true);
  const [showWidget, setShowWidget] = useState(true);
  const [color, setColor] = useState("#E87B45");
  const [hideBrand, setHideBrand] = useState(false);
  const [aboutBody, setAboutBody] = useState("");
  const [aboutLine, setAboutLine] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [workDeck, setWorkDeck] = useState("");
  const [blogDeck, setBlogDeck] = useState("");
  const [campusLead, setCampusLead] = useState("");
  const [campusBio, setCampusBio] = useState("");
  const [campusSyllabus, setCampusSyllabus] = useState<string[]>([]);
  const [campusFaqItems, setCampusFaqItems] = useState<CampusFaqItem[]>([]);
  const [themeMode, setThemeMode] = useState<"" | "light" | "dark">("");
  const [socials, setSocials] = useState({ youtube: "", instagram: "", tiktok: "", x: "", linkedin: "" });
  const [storeName, setStoreName] = useState("");
  const [storeUrl, setStoreUrl] = useState("/");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const picked = useRef(false);
  const hideNotice = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (hideNotice.current) window.clearTimeout(hideNotice.current);
    },
    [],
  );

  function readCampus(brand: Record<string, unknown>, name: string) {
    const lead = String(brand.campus_lead || brand.tagline || "");
    const lines = campusLines(brand.campus_syllabus);
    const questions = campusFaq(brand.campus_faq);
    setCampusLead(lead);
    setCampusBio(String(brand.campus_bio || "") || defaultCampusBio(name, lead));
    setCampusSyllabus(lines.length ? lines : ["An introduction", "The core lessons", "Practice", "A way to keep going"]);
    setCampusFaqItems(questions.length ? questions : CAMPUS_FAQ.map((item) => ({ ...item })));
  }

  function flashSaved() {
    setNotice("Saved");
    if (hideNotice.current) window.clearTimeout(hideNotice.current);
    hideNotice.current = window.setTimeout(() => setNotice(""), 1800);
  }

  useLayoutEffect(() => {
    let json: { shop?: { name?: string; logo_url?: string; brand_color?: string }; settings?: { brand?: Record<string, string | boolean> } } | null = null;
    try {
      const raw = sessionStorage.getItem("yangaa_store_design");
      json = raw ? JSON.parse(raw) : null;
    } catch {
      json = null;
    }
    if (!json?.settings && !json?.shop) return;
    const brand = (json.settings?.brand || {}) as Record<string, string | boolean>;
    const liveLook = parseStoreLook(String(brand.store_look || "")) || "otutuoma";
    setSavedLook(liveLook);
    setLogo(String(json.shop?.logo_url || ""));
    setBanner(String(brand.banner_url || ""));
    setBrandImage(String(liveLook === "orisis" ? brand.brand_image_url || brand.banner_url || "" : brand.brand_image_url || json.shop?.logo_url || ""));
    setLogoMode(brand.logo_mode === "text" || brand.logo_mode === "image" ? brand.logo_mode : liveLook === "orisis" ? "text" : "image");
    setStoreName(String(json.shop?.name || ""));
    setShowFeatured(brand.show_featured !== false);
    setShowBio(brand.show_bio !== false);
    setShowWork(brand.orisis_show_work !== false);
    setShowBlog(brand.orisis_show_blog !== false);
    setShowUpdates(brand.orisis_show_updates !== false);
    setShowWhatsapp(brand.show_whatsapp_button !== false);
    setShowWidget(widgetShown(brand));
    setColor(String(json.shop?.brand_color || "#E87B45"));
    setHideBrand(Boolean(brand.hide_yangaa_branding));
    setAboutBody(String(brand.orisis_about || ""));
    setAboutLine(String(brand.orisis_about_line || ""));
    setTagline(String(brand.tagline || ""));
    setDescription(String(brand.description || ""));
    setWorkDeck(String(brand.orisis_work_deck || ""));
    setBlogDeck(String(brand.orisis_blog_deck || ""));
    setThemeMode(brand.theme_mode === "light" || brand.theme_mode === "dark" ? brand.theme_mode : "");
    readCampus(brand as Record<string, unknown>, String(json.shop?.name || ""));
    setReady(true);
  }, []);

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
        const liveLook = parseStoreLook(String(brand.store_look || "")) || "otutuoma";
        setSavedLook(liveLook);
        if (!chosen && !picked.current) setLook(liveLook);
        setLogo(String(json.shop?.logo_url || ""));
        setBanner(String(brand.banner_url || ""));
        setBrandImage(String(liveLook === "orisis" ? brand.brand_image_url || brand.banner_url || "" : brand.brand_image_url || json.shop?.logo_url || ""));
        setLogoMode(brand.logo_mode === "text" || brand.logo_mode === "image" ? brand.logo_mode : liveLook === "orisis" ? "text" : "image");
        setStoreName(String(json.shop?.name || ""));
        setShowFeatured(brand.show_featured !== false);
        setShowBio(brand.show_bio !== false);
        setShowWork(brand.orisis_show_work !== false);
        setShowBlog(brand.orisis_show_blog !== false);
        setShowUpdates(brand.orisis_show_updates !== false);
        setShowWhatsapp(brand.show_whatsapp_button !== false);
        setShowWidget(widgetShown(brand));
        setColor(String(json.shop?.brand_color || "#E87B45"));
        setHideBrand(Boolean(brand.hide_yangaa_branding));
        setAboutBody(String(brand.orisis_about || ""));
        setAboutLine(String(brand.orisis_about_line || ""));
        setTagline(String(brand.tagline || ""));
        setDescription(String(brand.description || ""));
        setWorkDeck(String(brand.orisis_work_deck || ""));
        setBlogDeck(String(brand.orisis_blog_deck || ""));
        setThemeMode(brand.theme_mode === "light" || brand.theme_mode === "dark" ? brand.theme_mode : "");
        readCampus(brand as Record<string, unknown>, String(json.shop?.name || ""));
        setSocials({
          youtube: String(brand.ukema_youtube || ""),
          instagram: String(brand.ukema_instagram || ""),
          tiktok: String(brand.ukema_tiktok || ""),
          x: String(brand.ukema_x || ""),
          linkedin: String(brand.ukema_linkedin || ""),
        });
        if (json.shop) setStoreUrl(storefrontPath(json.shop));
        setReady(true);
        try {
          sessionStorage.setItem("yangaa_store_design", JSON.stringify({ shop: json.shop, settings: json.settings }));
        } catch {
          /* ignore quota */
        }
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
            if (res.ok) setSavedLook(chosen);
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
    const hold = holdOpen(700);
    setError("");
    setNotice("");
    setBusy(true);
    try {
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
              show_whatsapp_button: showWhatsapp,
              show_whatsapp_widget: showWidget,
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
      await hold();
      flashSaved();
      return true;
    } finally {
      setBusy(false);
    }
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
      {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
      {notice ? (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-6" role="status" aria-live="polite">
          <p className="text-[18px] font-semibold text-[#1b5e20]">Saved</p>
        </div>
      ) : null}

      {tab === "templates" ? (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold">Choose Your Template</h2>
              <p className="mt-1 text-[14px] text-[#667085]">
                Select a template that best suits your store&apos;s style. You can customize colors and sections in the next steps.
              </p>
            </div>
            <button type="button" disabled={busy} className="h-11 rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white disabled:opacity-70" onClick={() => void save()}>
              {busy ? "Updating…" : "Update Template"}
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
          <h2 className="text-[20px] font-semibold">{look === "orisis" ? "Logo and photo" : "Brand Assets"}</h2>
          <p className="text-[14px] text-[#667085]">
            {look === "orisis"
              ? "Choose what visitors see in the top corner, then add the round photo in the About section."
              : "Upload your logo, profile image, and cover banner to establish your brand identity"}
          </p>
          <h3 className="text-[16px] font-semibold">{look === "orisis" ? "Top corner" : "Brand Logo"}</h3>
          <p className="text-[13px] text-[#667085]">
            {look === "orisis"
              ? "Logo text shows your store name. Logo image shows a picture instead. Only the one you pick is used."
              : "Small brand text or logo in the top corner of your store. Text preferred. Image uploads: 14 x 25 pixels (adjusted to fit). Maximum Allowed File Size: 2MB"}
          </p>
          <div className="flex gap-4 text-[14px]">
            <label className="flex items-center gap-2">
              <input type="radio" checked={logoMode === "text"} onChange={() => setLogoMode("text")} /> Logo text
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={logoMode === "image"} onChange={() => setLogoMode("image")} /> Logo image
            </label>
          </div>
          {logoMode === "image" ? (
            <ImageUpload label="Logo image" hint="This picture shows in the top corner." value={logo} kind="logo" onUrl={setLogo} />
          ) : (
            <p className="rounded-xl border border-[#ece7f2] bg-[#faf8fb] px-4 py-3 text-[14px] text-[#1d2433]">
              Visitors see <span className="font-semibold">{cornerText(storeName)}</span> in the top corner.
              {look === "orisis" ? " One word shows the whole name. Two words show the first letter of each." : null}
            </p>
          )}
          <h3 className="text-[16px] font-semibold">{look === "orisis" ? "Round photo" : "Store Brand Image"}</h3>
          <p className="text-[13px] text-[#667085]">
            {look === "orisis"
              ? "This is the round photo under “Who is your store?” You can crop it after you choose the file."
              : "Large circular brand image on your store page alongside your store name and description. Maximum Allowed File Size: 2MB"}
          </p>
          <ImageUpload label={look === "orisis" ? "Round photo" : "Store Brand Image"} hint="Click to select file from File Manager Or upload new file" value={brandImage} kind="logo" onUrl={setBrandImage} />
          {look === "orisis" ? null : (
            <>
              <h3 className="text-[16px] font-semibold">Store Hero Banner (Optional)</h3>
              <p className="text-[13px] text-[#667085]">
                Full-width header image that displays at the top of your store page. Only available on store templates that support banners. Recommended size: 1440 x 450 pixels (rectangular).
              </p>
              <ImageUpload label="Store Hero Banner" hint="Click to select file from File Manager Or upload new file" value={banner} kind="banner" onUrl={setBanner} />
            </>
          )}
          <button type="button" disabled={busy} className="dash-update h-11 rounded-[4px] px-5 text-[15px] font-semibold text-white disabled:opacity-70" onClick={() => void save()}>
            {busy ? "Updating…" : "Update"}
          </button>
        </section>
      ) : null}

      {tab === "layout" && look === "campus" ? (
        <section className="mt-6 space-y-5 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[20px] font-semibold">Campus page</h2>
          <p className="text-[14px] text-[#667085]">These are the only words you can change on this template.</p>
          <Field label="Line under the title" help="The sentence under “Learn with” your store name.">
            <input className="mt-2 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[14px] font-normal" value={campusLead} onChange={(event) => setCampusLead(event.target.value)} />
          </Field>
          <div>
            <p className="text-[14px] font-medium">Syllabus</p>
            <p className="mt-0.5 text-[13px] font-normal leading-5 text-[#667085]">Each row is one line in the syllabus list.</p>
            <div className="mt-2 space-y-2">
              {campusSyllabus.map((line, index) => (
                <div key={`syllabus-${index}`} className="flex gap-2">
                  <input
                    className="h-11 min-w-0 flex-1 rounded-xl border border-[#ece7f2] px-3 text-[14px]"
                    value={line}
                    onChange={(event) => setCampusSyllabus(campusSyllabus.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))}
                  />
                  <button type="button" className="h-11 rounded-xl border border-[#ece7f2] px-3 text-[13px]" onClick={() => setCampusSyllabus(campusSyllabus.filter((_, itemIndex) => itemIndex !== index))}>
                    Remove
                  </button>
                </div>
              ))}
              <button type="button" className="h-10 rounded-full border border-[#ece7f2] px-4 text-[14px]" onClick={() => setCampusSyllabus([...campusSyllabus, ""])}>
                Add a line
              </button>
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-[14px] font-medium">Before you enroll</p>
            <p className="text-[13px] font-normal leading-5 text-[#667085]">Each question has its own answer.</p>
            {campusFaqItems.map((item, index) => (
              <div key={`faq-${index}`} className="space-y-2 rounded-xl border border-[#ece7f2] p-3">
                <input
                  className="h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[14px]"
                  value={item.q}
                  placeholder="Question"
                  onChange={(event) => setCampusFaqItems(campusFaqItems.map((row, rowIndex) => (rowIndex === index ? { ...row, q: event.target.value } : row)))}
                />
                <textarea
                  className="min-h-20 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px]"
                  value={item.a}
                  placeholder="Answer"
                  onChange={(event) => setCampusFaqItems(campusFaqItems.map((row, rowIndex) => (rowIndex === index ? { ...row, a: event.target.value } : row)))}
                />
                <button type="button" className="h-9 rounded-full border border-[#ece7f2] px-3 text-[13px]" onClick={() => setCampusFaqItems(campusFaqItems.filter((_, rowIndex) => rowIndex !== index))}>
                  Remove
                </button>
              </div>
            ))}
            <button type="button" className="h-10 rounded-full border border-[#ece7f2] px-4 text-[14px]" onClick={() => setCampusFaqItems([...campusFaqItems, { q: "", a: "" }])}>
              Add a question
            </button>
          </div>
          <Field label="Teacher bio" help="Shown beside the profile photo. Leave a blank line between paragraphs.">
            <textarea className="mt-2 min-h-48 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal" value={campusBio} onChange={(event) => setCampusBio(event.target.value)} />
          </Field>
          <button
            type="button"
            disabled={busy}
            className="dash-update h-11 rounded-[4px] px-5 text-[15px] font-semibold text-white disabled:opacity-70"
            onClick={() =>
              void save({
                campus_lead: campusLead.trim(),
                campus_bio: campusBio.trim(),
                campus_syllabus: campusSyllabus.map((line) => line.trim()).filter(Boolean),
                campus_faq: campusFaqItems.map((item) => ({ q: item.q.trim(), a: item.a.trim() })).filter((item) => item.q && item.a),
              })
            }
          >
            {busy ? "Updating…" : "Update"}
          </button>
        </section>
      ) : null}

      {tab === "layout" && look !== "campus" ? (
        <div className="mt-6 space-y-6">
        {look === "orisis" ? (
          <section className="space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
            <>
              <h2 className="text-[20px] font-semibold">Words on your homepage</h2>
              <p className="text-[14px] text-[#667085]">
                Each box changes one line on the page. Leave a box empty and that line stays as it is now. “Who is …” and “Hey, I’m …” always use your store name, so you do not type those.
              </p>
              <Field label="Big title at the top" help="The large heading visitors see first, under your store name.">
                <input className="mt-2 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[14px] font-normal" value={tagline} placeholder="Writing, ideas, and the work." onChange={(event) => setTagline(event.target.value)} />
              </Field>
              <Field label="Line under the big title" help="The sentence right under that heading.">
                <textarea className="mt-2 min-h-20 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal" value={description} placeholder="Shop your store. Pay on delivery or online." onChange={(event) => setDescription(event.target.value)} />
              </Field>
              <Field label="Line under the Work section" help="The short sentence under the heading “The work”, just before your products.">
                <textarea className="mt-2 min-h-20 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal" value={workDeck} placeholder="Tools, files, and courses from your store." onChange={(event) => setWorkDeck(event.target.value)} />
              </Field>
              <Field label="Line under the blog section" help="The sentence under the heading “Explore your curiosity”, just before your posts.">
                <textarea className="mt-2 min-h-20 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal" value={blogDeck} placeholder="Longer notes from the journal." onChange={(event) => setBlogDeck(event.target.value)} />
              </Field>
              <Field label="Line under Who is your store" help="The one sentence under “Who is your store name?” That heading is filled in from your store name.">
                <input className="mt-2 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[14px] font-normal" value={aboutLine} placeholder="A shop with a point of view." onChange={(event) => setAboutLine(event.target.value)} />
              </Field>
              <Field label="Your story" help="The paragraphs under “Hey, I’m your store name.” Press Enter to start a new paragraph.">
                <textarea
                  className="mt-2 min-h-36 w-full rounded-xl border border-[#ece7f2] px-3 py-2 text-[14px] font-normal"
                  value={aboutBody}
                  placeholder="Write the first paragraph. Press Enter, then write the next one."
                  onChange={(event) => setAboutBody(event.target.value)}
                />
              </Field>
            </>
          </section>
        ) : null}
        {look === "orisis" ? (
          <section className="space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
            <h2 className="text-[22px] font-semibold">Blog posts</h2>
            <p className="text-[15px] text-[#667085]">
              Each post needs a title, a photo, and the writing. Publish it here and it shows in the blog section. Tap a post to edit it, or Delete to remove it. This box saves on its own.
            </p>
            <JournalEditor variant="orisis" showHeading={false} />
          </section>
        ) : null}
        <section className="space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
          {look === "orisis" ? (
            <>
              <h2 className="text-[20px] font-semibold">Social media links</h2>
              <p className="text-[14px] text-[#667085]">
                These show as icons under your photo and again at the bottom of the page. Paste a link to show that icon. Leave it blank to hide it.
              </p>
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
          <h2 className="text-[20px] font-semibold">What shows on the page</h2>
          <p className="text-[15px] text-[#667085]">
            {look === "orisis" ? "Turn a part of the homepage on or off. The top of the page, with your name and title, always stays." : "Show or hide sections on your storefront"}
          </p>
          {look === "orisis" ? (
            <div className="space-y-3">
              <SectionSwitch title="The work" help="Your products, under the heading “The work”." checked={showWork} onChange={setShowWork} />
              <SectionSwitch title="Blog" help="Your posts, under “Explore your curiosity”. This stays hidden when you have no posts." checked={showBlog} onChange={setShowBlog} />
              <SectionSwitch title="About me" help="“Who is your store?”, your photo, and your story." checked={showBio} onChange={setShowBio} />
              <SectionSwitch title="Email updates" help="The “Receive updates from us” box at the bottom of the page." checked={showUpdates} onChange={setShowUpdates} />
            </div>
          ) : (
            <div className="space-y-3">
              <SectionSwitch title="Featured products" help="The row of products you have marked as featured." checked={showFeatured} onChange={setShowFeatured} />
              <SectionSwitch title="About the store" help="The short description of the store." checked={showBio} onChange={setShowBio} />
            </div>
          )}
          <div className="space-y-3">
            <SectionSwitch title="WhatsApp button" help="The Chat on WhatsApp button, and the support button in the header when it opens WhatsApp." checked={showWhatsapp} onChange={setShowWhatsapp} />
            <SectionSwitch title="WhatsApp widget" help="The round green button that stays in the corner of every page." checked={showWidget} onChange={setShowWidget} />
          </div>
          <button
            type="button"
            disabled={busy}
            className="dash-update h-11 rounded-[4px] px-5 text-[15px] font-semibold text-white disabled:opacity-70"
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
                      orisis_show_work: showWork,
                      orisis_show_blog: showBlog,
                      orisis_show_updates: showUpdates,
                    }
                  : {},
              );
            }}
          >
            {busy ? "Updating…" : "Update"}
          </button>
        </section>
        </div>
      ) : null}

      {tab === "style" ? (
        <section className="mt-6 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[20px] font-semibold">{look === "orisis" ? "Light or dark" : "Color Pallete"}</h2>
          <p className="text-[14px] text-[#667085]">
            {look === "orisis"
              ? "This template does not use a brand color. Choose whether the page is dark or light."
              : "Define your brand colors and visual style. Light or dark applies to every template."}
          </p>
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
          {look === "orisis" ? null : (
            <div>
              <p className="text-[14px] font-medium">Primary Color</p>
              <div className="mt-2">
                <BrandColorPicker value={color} onChange={setColor} />
              </div>
            </div>
          )}
          <label className="flex items-start gap-3 text-[15px]">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-[#ff751f]" checked={hideBrand} onChange={(event) => setHideBrand(event.target.checked)} />
            <span>
              <span className="font-medium">Hide Yangaa branding</span>
              <span className="mt-1 block text-[15px] font-normal text-[#667085]">Removes “Made with Yangaa” from the bottom of the store.</span>
            </span>
          </label>
          <button type="button" disabled={busy} className="dash-update h-11 rounded-[4px] px-5 text-[15px] font-semibold text-white disabled:opacity-70" onClick={() => void save()}>
            {busy ? "Updating…" : "Update"}
          </button>
        </section>
      ) : null}
    </div>
  );
}
