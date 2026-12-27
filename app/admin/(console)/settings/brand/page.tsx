"use client";

import { useState } from "react";
import { ImageUpload } from "@/components/admin/image-upload";
import { VideoField } from "@/components/admin/video-field";
import { BrandColorPicker } from "@/components/admin/brand-color-picker";
import { Field, inputClass, areaClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

export default function Page() {
  return (
    <SettingsForm
      title="Brand"
      subtitle="These details appear on your customer storefront."
      build={(form, current) => ({
        shop: {
          brand_color: String(form.get("brand_color") || "#E87B45"),
          logo_url: String(form.get("logo_url") || ""),
          phone: String(form.get("phone") || ""),
        },
        settings: {
          ...current.settings,
          brand: {
            ...((current.settings.brand as object) || {}),
            tagline: String(form.get("tagline") || ""),
            description: String(form.get("description") || ""),
            banner_url: String(form.get("banner_url") || ""),
            video_url: String(form.get("video_url") || ""),
            video_poster_url: String(form.get("video_poster_url") || ""),
            cta_label: String(form.get("cta_label") || "Shop products"),
            cta_url: String(form.get("cta_url") || "#products"),
            hero_style: String(form.get("hero_style") || "classic") === "promo" ? "promo" : "classic",
            store_template: String(form.get("store_template") || "1") === "2" ? "2" : "1",
            whatsapp: String(form.get("phone") || ""),
          },
        },
      })}
    >
      {(current) => {
        const brand = (current.settings.brand || {}) as Record<string, string>;
        return <BrandFields current={current} brand={brand} />;
      }}
    </SettingsForm>
  );
}

function BrandFields({
  current,
  brand,
}: {
  current: { shop: Record<string, unknown>; settings: Record<string, unknown> };
  brand: Record<string, string>;
}) {
  const [logo, setLogo] = useState(shopValue(current.shop, "logo_url"));
  const [banner, setBanner] = useState(brand.banner_url || "");
  const [video, setVideo] = useState(brand.video_url || "");
  const [poster, setPoster] = useState(brand.video_poster_url || "");
  const [color, setColor] = useState(shopValue(current.shop, "brand_color") || "#E87B45");

  return (
    <>
      <Field label="Primary color">
        <BrandColorPicker value={color} onChange={setColor} name="brand_color" />
      </Field>
      <ImageUpload label="Logo" hint="Tap to add logo" value={logo} kind="logo" name="logo_url" onUrl={setLogo} />
      <ImageUpload
        label="Hero photo"
        hint="Big photo at the top of your shop — not a product picture"
        value={banner}
        kind="banner"
        name="banner_url"
        onUrl={setBanner}
      />
      <VideoField
        url={video}
        poster={poster}
        onChange={(next) => {
          setVideo(next.url);
          setPoster(next.poster);
        }}
      />
      <input type="hidden" name="video_url" value={video} />
      <input type="hidden" name="video_poster_url" value={poster} />
      <Field label="WhatsApp / phone">
        <input name="phone" defaultValue={shopValue(current.shop, "phone") || brand.whatsapp || ""} className={inputClass} placeholder="0803 000 0000" />
        <p className="mt-1 text-[12px] text-muted">This number is the small WhatsApp button on the bottom right of your store.</p>
      </Field>
      <Field label="Store template">
        <select name="store_template" defaultValue={brand.store_template === "2" ? "2" : "1"} className={inputClass}>
          <option value="1">Template 1 — classic store</option>
          <option value="2">Template 2 — shop look</option>
        </select>
      </Field>
      <Field label="Top of shop">
        <select name="hero_style" defaultValue={brand.hero_style === "promo" ? "promo" : "classic"} className={inputClass}>
          <option value="classic">Full photo hero</option>
          <option value="promo">Promo card</option>
        </select>
      </Field>
      <Field label="Tagline">
        <input name="tagline" defaultValue={brand.tagline || brand.slogan || ""} className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea name="description" defaultValue={brand.description || ""} className={areaClass} />
      </Field>
    </>
  );
}
