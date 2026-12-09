"use client";

import { Field, inputClass, areaClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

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
            <Field label="WhatsApp / phone">
              <input name="phone" defaultValue={shopValue(current.shop, "phone") || brand.whatsapp || ""} className={inputClass} />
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
