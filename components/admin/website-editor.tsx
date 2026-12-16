"use client";

import { useEffect, useState } from "react";
import { ImageUpload } from "@/components/admin/image-upload";
import { ShareShop } from "@/components/admin/share-shop";
import { VideoField } from "@/components/admin/video-field";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";
import { shopValue } from "@/components/admin/settings-form";
import { storefrontPath } from "@/lib/shop/url";

export function WebsiteEditor() {
  const [shop, setShop] = useState<Record<string, unknown> | null>(null);
  const [logo, setLogo] = useState("");
  const [banner, setBanner] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [cta, setCta] = useState("Shop products");
  const [heroStyle, setHeroStyle] = useState<"classic" | "promo">("classic");
  const [color, setColor] = useState("#E87B45");
  const [video, setVideo] = useState("");
  const [poster, setPoster] = useState("");
  const [name, setName] = useState("");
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
      });
  }, []);

  async function save() {
    setSaving(true);
    setError("");
    setSaved("");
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
            cta_url: "#products",
            hero_style: heroStyle,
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

  if (!shop) return <p className="text-sm text-muted">Loading website…</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Website"
        subtitle="Logo, shop photo, words, and video. This is what shoppers see."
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
        <Card className="space-y-3 p-4">
          <Field label="Shop name">
            <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Shop color">
            <input type="color" className="h-11 w-16 cursor-pointer rounded-lg border border-line" value={color} onChange={(event) => setColor(event.target.value)} />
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
            <select
              className={inputClass}
              value={heroStyle}
              onChange={(event) => setHeroStyle(event.target.value === "promo" ? "promo" : "classic")}
            >
              <option value="classic">Full photo hero</option>
              <option value="promo">Promo card</option>
            </select>
            <p className="mt-1 text-[12px] text-muted">
              Promo card is the compact offer banner. The bottom shop CTA always uses that look.
            </p>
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
        <Card className="p-4">
          <VideoField url={video} poster={poster} onChange={(next) => { setVideo(next.url); setPoster(next.poster); }} />
        </Card>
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
