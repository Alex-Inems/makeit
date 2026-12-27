"use client";

import { Field, areaClass, inputClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

export default function Page() {
  return (
    <SettingsForm
      title="Profile Settings"
      subtitle="Update your profile and ensure your information is up to date."
      stayOnSave
      saveLabel="Update Settings"
      build={(form, current) => ({
        shop: {
          name: String(form.get("store_name") || shopValue(current.shop, "name")),
          email: String(form.get("email") || ""),
          phone: String(form.get("phone") || ""),
        },
        settings: {
          ...current.settings,
          brand: {
            ...((current.settings.brand as object) || {}),
            first_name: String(form.get("first_name") || ""),
            last_name: String(form.get("last_name") || ""),
            description: String(form.get("description") || ""),
            instagram: String(form.get("instagram") || ""),
            twitter: String(form.get("twitter") || ""),
            facebook: String(form.get("facebook") || ""),
            youtube: String(form.get("youtube") || ""),
            tiktok: String(form.get("tiktok") || ""),
            linkedin: String(form.get("linkedin") || ""),
            pinterest: String(form.get("pinterest") || ""),
            reddit: String(form.get("reddit") || ""),
            whatsapp: String(form.get("whatsapp") || ""),
          },
        },
      })}
    >
      {(current) => {
        const brand = (current.settings.brand || {}) as Record<string, string>;
        return (
          <>
            <Field label="First Name*">
              <input name="first_name" defaultValue={brand.first_name || current.account?.first_name || ""} placeholder="Enter your first name" className={inputClass} />
            </Field>
            <Field label="Last Name*">
              <input name="last_name" defaultValue={brand.last_name || current.account?.last_name || ""} placeholder="Enter your last name" className={inputClass} />
            </Field>
            <Field label="E-mail Address">
              <input name="email" type="email" defaultValue={shopValue(current.shop, "email")} className={inputClass} />
            </Field>
            <Field label="Store Description">
              <textarea name="description" defaultValue={brand.description || ""} placeholder="Tell buyers what your store is about" className={areaClass} maxLength={150} />
            </Field>
            <h2 className="text-[16px] font-semibold">Social Media Details (Visible on Store)</h2>
            <p className="text-[13px] text-muted">Allow your customers find you on the interwebs</p>
            <Field label="Instagram Username">
              <input name="instagram" defaultValue={brand.instagram || ""} placeholder="username" className={inputClass} />
            </Field>
            <Field label="Twitter/X Username">
              <input name="twitter" defaultValue={brand.twitter || ""} placeholder="username" className={inputClass} />
            </Field>
            <Field label="Facebook URL">
              <input name="facebook" defaultValue={brand.facebook || ""} placeholder="@username or profile URL" className={inputClass} />
            </Field>
            <Field label="Youtube Username">
              <input name="youtube" defaultValue={brand.youtube || ""} placeholder="@username" className={inputClass} />
            </Field>
            <Field label="TikTok Handle/Username">
              <input name="tiktok" defaultValue={brand.tiktok || ""} placeholder="@username" className={inputClass} />
            </Field>
            <Field label="LinkedIn Profile URL">
              <input name="linkedin" defaultValue={brand.linkedin || ""} placeholder="LinkedIn profile URL" className={inputClass} />
            </Field>
            <Field label="Pinterest Profile URL">
              <input name="pinterest" defaultValue={brand.pinterest || ""} placeholder="pinterest.com/username" className={inputClass} />
            </Field>
            <Field label="Reddit Profile URL">
              <input name="reddit" defaultValue={brand.reddit || ""} placeholder="reddit.com/user/username" className={inputClass} />
            </Field>
            <Field label="WhatsApp Number">
              <input name="whatsapp" defaultValue={brand.whatsapp || shopValue(current.shop, "phone")} placeholder="+234 801 234 5678" className={inputClass} />
            </Field>
            <h2 className="text-[16px] font-semibold">Yangaa Support Details</h2>
            <p className="text-[13px] text-muted">This is for when we at Yangaa need to reach you, this isn&apos;t public.</p>
            <Field label="Contact Phone Number">
              <input name="phone" defaultValue={shopValue(current.shop, "phone")} placeholder="+234 000 000 0000" className={inputClass} />
            </Field>
            <input type="hidden" name="store_name" value={shopValue(current.shop, "name")} />
          </>
        );
      }}
    </SettingsForm>
  );
}
