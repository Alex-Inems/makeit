"use client";

import { useState } from "react";
import { Field, inputClass, areaClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";
import { captureVideoPoster } from "@/lib/storefront/video-poster";

export default function Page() {
  return (
    <SettingsForm
      title="Brand"
      subtitle="These details appear on your customer storefront."
      build={(form, current) => ({
        shop: {
          brand_color: String(form.get("brand_color") || "#0F766E"),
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
            whatsapp: String(form.get("phone") || ""),
          },
        },
      })}
    >
      {(current) => {
        const brand = (current.settings.brand || {}) as Record<string, string>;
        return (
          <>
            <Field label="Primary color">
              <input name="brand_color" defaultValue={shopValue(current.shop, "brand_color") || "#0F766E"} className={inputClass} />
            </Field>
            <Field label="Logo URL">
              <input name="logo_url" defaultValue={shopValue(current.shop, "logo_url")} className={inputClass} />
            </Field>
            <Field label="Banner URL">
              <input name="banner_url" defaultValue={brand.banner_url || ""} className={inputClass} />
            </Field>
            <HomeVideoField current={brand.video_url || ""} poster={brand.video_poster_url || ""} />
            <Field label="WhatsApp / phone">
              <input name="phone" defaultValue={shopValue(current.shop, "phone") || brand.whatsapp || ""} className={inputClass} placeholder="0803 000 0000" />
              <p className="mt-1 text-[12px] text-muted">This number is the small WhatsApp button on the bottom right of your store.</p>
            </Field>
            <Field label="Tagline">
              <input name="tagline" defaultValue={brand.tagline || brand.slogan || ""} className={inputClass} />
            </Field>
            <Field label="Description">
              <textarea name="description" defaultValue={brand.description || ""} className={areaClass} />
            </Field>
          </>
        );
      }}
    </SettingsForm>
  );
}

function HomeVideoField({ current, poster }: { current: string; poster: string }) {
  const [url, setUrl] = useState(current);
  const [posterUrl, setPosterUrl] = useState(poster);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onFile(file: File) {
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    const preview = await captureVideoPoster(file);
    if (preview) body.set("poster", preview);
    const res = await fetch("/api/shop/brand/media", { method: "POST", body });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not upload video");
      return;
    }
    setUrl(json.url);
    setPosterUrl(json.poster || "");
  }

  return (
    <Field label="Homepage video (before the checkout CTA)">
      <input type="hidden" name="video_url" value={url} />
      <input type="hidden" name="video_poster_url" value={posterUrl} />
      <input
        className={inputClass}
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder="YouTube, Vimeo, or MP4 URL"
      />
      <input
        className="mt-2 block w-full text-[13px]"
        type="file"
        accept="video/mp4,video/webm"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onFile(file);
        }}
      />
      <p className="mt-1 text-[12px] text-muted">
        Upload up to 50MB. Shoppers see a still until they press play. The clip is streamed for playback only — it is not offered as a download.
      </p>
      {busy ? <p className="mt-1 text-[12px] text-muted">Uploading…</p> : null}
      {error ? <p className="mt-1 text-[12px] text-danger">{error}</p> : null}
    </Field>
  );
}
