"use client";

import { useEffect, useState } from "react";
import { BrandColorPicker } from "@/components/admin/brand-color-picker";
import { ImageUpload } from "@/components/admin/image-upload";
import { ShareShop } from "@/components/admin/share-shop";
import { VideoField } from "@/components/admin/video-field";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";
import { shopValue } from "@/components/admin/settings-form";
import { JournalEditor } from "@/components/admin/journal-editor";
import { storefrontPath } from "@/lib/shop/url";
import { STORE_FONTS, fontStack, storeFont, storeFontStylesheet } from "@/lib/storefront/fonts";

export function WebsiteEditor() {
  const [shop, setShop] = useState<Record<string, unknown> | null>(null);
  const [logo, setLogo] = useState("");
  const [banner, setBanner] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [cta, setCta] = useState("Shop products");
  const [heroStyle, setHeroStyle] = useState<"classic" | "promo">("classic");
  const [look, setLook] = useState("tuntun");
  const [ukema, setUkema] = useState({
    greeting: "",
    pill: "",
    offerTitle: "",
    offerBody: "",
    offerButton: "",
    offerUrl: "",
    press: "",
    helpHeading: "",
    aboutHeading: "",
    postsHeading: "",
    newsHeading: "",
    newsBody: "",
    youtube: "",
    instagram: "",
    tiktok: "",
    x: "",
    linkedin: "",
    faq: "",
  });
  const [color, setColor] = useState("#E87B45");
  const [video, setVideo] = useState("");
  const [poster, setPoster] = useState("");
  const [name, setName] = useState("");
  const [font, setFont] = useState("");
  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const [aboutLine, setAboutLine] = useState("");
  const [aboutBody, setAboutBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => {
        const nextShop = json.shop ?? {};
        const brand = (json.settings?.brand || {}) as Record<string, string>;
        setShop(nextShop);
        setName(String(nextShop.name || ""));
        setLogo(String(nextShop.logo_url || ""));
        setColor(String(nextShop.brand_color || "#E87B45"));
        setTagline(brand.tagline || brand.slogan || "");
        setDescription(brand.description || "");
        setBanner(brand.banner_url || "");
        setVideo(brand.video_url || "");
        setPoster(brand.video_poster_url || "");
        setCta(brand.cta_label || "Shop products");
        setHeroStyle(brand.hero_style === "promo" ? "promo" : "classic");
        setLook(String(brand.store_look || "tuntun"));
        setFont(storeFont(brand.font)?.name || "");
        setThemeMode(brand.theme_mode === "light" ? "light" : "dark");
        setAboutLine(brand.orisis_about_line || "");
        setAboutBody(
          brand.store_look === "orisis"
            ? [brand.orisis_about_line, brand.orisis_about].map((line) => String(line || "").trim()).filter(Boolean).join("\n\n")
            : brand.orisis_about || "",
        );
        setUkema({
          greeting: brand.ukema_greeting || "",
          pill: brand.ukema_pill || "",
          offerTitle: brand.ukema_offer_title || "",
          offerBody: brand.ukema_offer_body || "",
          offerButton: brand.ukema_offer_button || "",
          offerUrl: brand.ukema_offer_url || "",
          press: brand.ukema_press || "",
          helpHeading: brand.ukema_help_heading || "",
          aboutHeading: brand.ukema_about_heading || "",
          postsHeading: brand.ukema_posts_heading || "",
          newsHeading: brand.ukema_news_heading || "",
          newsBody: brand.ukema_news_body || "",
          youtube: brand.ukema_youtube || "",
          instagram: brand.ukema_instagram || "",
          tiktok: brand.ukema_tiktok || "",
          x: brand.ukema_x || "",
          linkedin: brand.ukema_linkedin || "",
          faq: brand.ukema_faq || "",
        });
      });
  }, []);

  async function save() {
    setSaving(true);
    setError("");
    setSaved("");
    const orisis = look === "orisis";
    const res = await fetch("/api/shop/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shop: { name: name.trim() || shopValue(shop || {}, "name"), logo_url: logo, brand_color: color },
        settings: {
          brand: {
            tagline: tagline.trim(),
            description: description.trim(),
            banner_url: banner,
            video_url: video,
            video_poster_url: poster,
            cta_label: cta.trim() || "Shop products",
            cta_url: ukema.offerUrl.trim() || "#products",
            hero_style: heroStyle,
            ukema_greeting: ukema.greeting.trim(),
            ukema_pill: ukema.pill.trim(),
            ukema_offer_title: ukema.offerTitle.trim(),
            ukema_offer_body: ukema.offerBody.trim(),
            ukema_offer_button: ukema.offerButton.trim(),
            ukema_offer_url: ukema.offerUrl.trim(),
            ukema_press: ukema.press.trim(),
            ukema_help_heading: ukema.helpHeading.trim(),
            ukema_about_heading: ukema.aboutHeading.trim(),
            ukema_posts_heading: ukema.postsHeading.trim(),
            ukema_news_heading: ukema.newsHeading.trim(),
            ukema_news_body: ukema.newsBody.trim(),
            ukema_youtube: ukema.youtube.trim(),
            ukema_instagram: ukema.instagram.trim(),
            ukema_tiktok: ukema.tiktok.trim(),
            ukema_x: ukema.x.trim(),
            ukema_linkedin: ukema.linkedin.trim(),
            ukema_faq: ukema.faq.trim(),
            font: storeFont(font)?.name || "",
            theme_mode: themeMode,
            ...(orisis
              ? {}
              : {
                  orisis_about_line: aboutLine.trim(),
                  orisis_about: aboutBody.trim(),
                }),
          },
        },
      }),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Could not save website");
      return;
    }
    setSaved("Saved");
    const { goAdminOverview } = await import("@/lib/admin/after-save");
    goAdminOverview();
  }

  const website = shop ? storefrontPath(shop as { shop_domain?: string; primary_domain?: string }) : "";
  const orisis = look === "orisis";

  if (!shop) return <p className="text-sm text-muted">Loading website…</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Website"
        subtitle={orisis ? "Name, the opening lines, about, and the blog." : "Logo, shop photo, words, and video. This is what shoppers see."}
        hideActionsOnMobile
        primary={
          <Button type="button" disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
        secondary={
          website ? (
            <Button href={website} variant="secondary">
              See shop
            </Button>
          ) : null
        }
      />
      {website ? (
        <a href={website} className="mb-3 inline-flex min-h-11 items-center text-[15px] text-accent md:hidden">
          See shop
        </a>
      ) : null}
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      {saved ? <p className="mb-3 text-sm text-accent">{saved}</p> : null}
      <div className="space-y-4">
        {orisis ? (
          <Card className="space-y-3 p-4">
            <Field label="Name">
              <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
              <p className="mt-1 text-[12px] text-muted">This name fills “Who is …” and “Hey, I’m …”.</p>
            </Field>
            <Field label="Title">
              <input className={inputClass} value={tagline} onChange={(event) => setTagline(event.target.value)} placeholder="Writing, ideas, and the work." />
            </Field>
            <Field label="Subtext">
              <textarea className={areaClass} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="The line under the title." />
            </Field>
            <p className="text-[13px] text-muted">About me and the social links are edited in Store design, under Layout, for this template.</p>
            <Field label="Typography">
              <select className={inputClass} value={font} onChange={(event) => setFont(event.target.value)} style={fontStack(font) ? { fontFamily: fontStack(font) } : undefined}>
                <option value="">Store default</option>
                {(["Sans", "Serif", "Display", "Mono"] as const).map((group) => (
                  <optgroup key={group} label={group}>
                    {STORE_FONTS.filter((item) => item.group === group).map((item) => (
                      <option key={item.name} value={item.name}>{item.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {font ? (
                <>
                  <link rel="stylesheet" href={storeFontStylesheet(font)} />
                  <p className="mt-2 text-[22px] leading-tight" style={{ fontFamily: fontStack(font) }}>{font}</p>
                </>
              ) : null}
            </Field>
            <Field label="Background">
              <select className={inputClass} value={themeMode} onChange={(event) => setThemeMode(event.target.value === "light" ? "light" : "dark")}>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
              <p className="mt-1 text-[12px] text-muted">Shoppers do not see this switch. You can also try it on the preview.</p>
            </Field>
            <p className="text-[13px] text-muted">Products you upload show on the page with their own photo, title, and description.</p>
            <Button href="/dashboard/products" variant="secondary">Edit products</Button>
          </Card>
        ) : (
        <Card className="space-y-3 p-4">
          <Field label="Shop name">
            <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Shop color">
            <BrandColorPicker value={color} onChange={setColor} />
          </Field>
          <Field label="Typography">
            <select className={inputClass} value={font} onChange={(event) => setFont(event.target.value)} style={fontStack(font) ? { fontFamily: fontStack(font) } : undefined}>
              <option value="">Store default</option>
              {(["Sans", "Serif", "Display", "Mono"] as const).map((group) => (
                <optgroup key={group} label={group}>
                  {STORE_FONTS.filter((item) => item.group === group).map((item) => (
                    <option key={item.name} value={item.name}>{item.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-1 text-[12px] text-muted">Used for headings and body across the shop. {STORE_FONTS.length} typefaces.</p>
            {font ? (
              <>
                <link rel="stylesheet" href={storeFontStylesheet(font)} />
                <p className="mt-2 text-[22px] leading-tight" style={{ fontFamily: fontStack(font) }}>{font}</p>
              </>
            ) : null}
          </Field>
          <ImageUpload label="Logo" hint="Tap to add logo" value={logo} kind="logo" onUrl={setLogo} />
          <ImageUpload
            label="Hero photo"
            hint="Big photo at the top of your shop — not a product picture"
            value={banner}
            kind="banner"
            onUrl={setBanner}
          />
          <Field label="Top of shop">
            <select className={inputClass} value={heroStyle} onChange={(event) => setHeroStyle(event.target.value === "promo" ? "promo" : "classic")}>
              <option value="classic">Full photo hero</option>
              <option value="promo">Promo card</option>
            </select>
            <p className="mt-1 text-[12px] text-muted">Promo card is the compact offer banner. The bottom shop panel keeps its own look.</p>
          </Field>
          <Field label="Tagline">
            <input className={inputClass} value={tagline} onChange={(event) => setTagline(event.target.value)} placeholder="Fresh meals. Ready today." />
          </Field>
          <Field label="About your shop">
            <textarea className={areaClass} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Who you are and what you sell." />
          </Field>
          <Field label="Button text">
            <input className={inputClass} value={cta} onChange={(event) => setCta(event.target.value)} />
          </Field>
        </Card>
        )}
        {look === "ukema" ? (
          <Card className="space-y-3 p-4">
            <h2 className="text-[15px] font-semibold">Ukema homepage</h2>
            <p className="text-[13px] text-muted">
              Greeting, portrait, and about use the fields above. Collections become the help cards. The first product is the overview. Products fill the work grid. Blog posts fill the journal.
            </p>
            <Field label="Subscribe button">
              <input className={inputClass} value={ukema.pill} placeholder="Join the newsletter" onChange={(event) => setUkema({ ...ukema, pill: event.target.value })} />
            </Field>
            <Field label="Greeting">
              <input className={inputClass} value={ukema.greeting} placeholder="Hey friends" onChange={(event) => setUkema({ ...ukema, greeting: event.target.value })} />
            </Field>
            <Field label="Featured offer title">
              <input className={inputClass} value={ukema.offerTitle} placeholder="Uses your first product when empty" onChange={(event) => setUkema({ ...ukema, offerTitle: event.target.value })} />
            </Field>
            <Field label="Featured offer">
              <textarea className={areaClass} value={ukema.offerBody} onChange={(event) => setUkema({ ...ukema, offerBody: event.target.value })} />
            </Field>
            <Field label="Featured button">
              <input className={inputClass} value={ukema.offerButton} onChange={(event) => setUkema({ ...ukema, offerButton: event.target.value })} />
            </Field>
            <Field label="Featured link">
              <input className={inputClass} value={ukema.offerUrl} placeholder="/products/your-product" onChange={(event) => setUkema({ ...ukema, offerUrl: event.target.value })} />
            </Field>
            <Field label="As featured in">
              <textarea className={areaClass} value={ukema.press} placeholder="One name per line" onChange={(event) => setUkema({ ...ukema, press: event.target.value })} />
            </Field>
            <Field label="Help heading">
              <input className={inputClass} value={ukema.helpHeading} placeholder="How can I help you?" onChange={(event) => setUkema({ ...ukema, helpHeading: event.target.value })} />
            </Field>
            <Field label="About heading">
              <input className={inputClass} value={ukema.aboutHeading} onChange={(event) => setUkema({ ...ukema, aboutHeading: event.target.value })} />
            </Field>
            <Field label="Writing heading">
              <input className={inputClass} value={ukema.postsHeading} placeholder="Latest writing" onChange={(event) => setUkema({ ...ukema, postsHeading: event.target.value })} />
            </Field>
            <Field label="Newsletter heading">
              <input className={inputClass} value={ukema.newsHeading} onChange={(event) => setUkema({ ...ukema, newsHeading: event.target.value })} />
            </Field>
            <Field label="FAQ">
              <textarea className={areaClass} value={ukema.faq} placeholder={"How do I get it? | It is ready on your account after payment."} onChange={(event) => setUkema({ ...ukema, faq: event.target.value })} />
            </Field>
            <Field label="Newsletter note">
              <textarea className={areaClass} value={ukema.newsBody} onChange={(event) => setUkema({ ...ukema, newsBody: event.target.value })} />
            </Field>
          </Card>
        ) : null}
        {orisis ? null : (
        <Card className="space-y-3 p-4">
          <h2 className="text-[15px] font-semibold">Appearance</h2>
          <p className="text-[13px] text-muted">Light or dark is set here. Shoppers do not see a switch.</p>
          <Field label="Orisis background">
            <select className={inputClass} value={themeMode} onChange={(event) => setThemeMode(event.target.value === "light" ? "light" : "dark")}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </Field>
          <Field label="About, one line">
            <input className={inputClass} value={aboutLine} placeholder="The line under Who is…" onChange={(event) => setAboutLine(event.target.value)} />
          </Field>
          <Field label="About me">
            <textarea className={areaClass} value={aboutBody} placeholder="One paragraph per line. This is the full about." onChange={(event) => setAboutBody(event.target.value)} />
          </Field>
        </Card>
        )}
        {orisis ? null : (
        <Card className="space-y-3 p-4">
          <h2 className="text-[15px] font-semibold">Social links</h2>
          <p className="text-[13px] text-muted">These show beside your photo and in the footer. Leave a blank one out.</p>
          {(
            [
              ["youtube", "YouTube"],
              ["instagram", "Instagram"],
              ["tiktok", "TikTok"],
              ["x", "X"],
              ["linkedin", "LinkedIn"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <input className={inputClass} value={ukema[key]} placeholder="https://" onChange={(event) => setUkema({ ...ukema, [key]: event.target.value })} />
            </Field>
          ))}
        </Card>
        )}
        <Card className="space-y-3 p-4">
          <JournalEditor variant={orisis ? "orisis" : "default"} />
        </Card>
        {orisis ? null : (
        <Card className="p-4">
          <VideoField url={video} poster={poster} onChange={(next) => { setVideo(next.url); setPoster(next.poster); }} />
        </Card>
        )}
        <Card className="p-4">
          <ShareShop url={website} name={name || "my shop"} />
        </Card>
        <MobileSave>
          <Button type="button" disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </MobileSave>
      </div>
    </div>
  );
}
