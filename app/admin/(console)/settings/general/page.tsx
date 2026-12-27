"use client";

import { Field, areaClass, inputClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";
import { ImageUpload } from "@/components/admin/image-upload";
import { useState } from "react";

export default function GeneralSettings() {
  return (
    <SettingsForm
      title="Store Settings"
      subtitle="Update your public profile with relevant and meaningful information."
      stayOnSave
      saveLabel="Update Settings"
      build={(form, current) => ({
        shop: {
          name: String(form.get("name") || ""),
          phone: String(form.get("phone") || ""),
          email: String(form.get("email") || ""),
          city: String(form.get("city") || ""),
          logo_url: String(form.get("logo_url") || ""),
        },
        settings: {
          ...current.settings,
          brand: {
            ...((current.settings.brand as object) || {}),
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
            cta_label: String(form.get("cta_label") || "Buy Now"),
          },
          checkout: {
            ...((current.settings.checkout as object) || {}),
            collect_phone: form.get("collect_phone") === "on",
            collect_city: form.get("collect_city") === "on",
            collect_postcode: form.get("collect_postcode") === "on",
            instant_checkout: form.get("instant_checkout") === "on",
            cross_sell: form.get("cross_sell") === "on",
            tax_enabled: form.get("tax_enabled") === "on",
            tax_rate: String(form.get("tax_rate") || ""),
            show_categories: form.get("show_categories") === "on",
            ratings: form.get("ratings") === "on",
            show_ratings: form.get("show_ratings") === "on",
            show_ratings_home: form.get("show_ratings_home") === "on",
            show_sales_home: form.get("show_sales_home") === "on",
            course_comments: form.get("course_comments") === "on",
            affiliate_network: form.get("affiliate_network") === "on",
            fee_payer: String(form.get("fee_payer") || "merchant"),
          },
        },
      })}
    >
      {(current) => <GeneralFields current={current} />}
    </SettingsForm>
  );
}

function GeneralFields({ current }: { current: { shop: Record<string, unknown>; settings: Record<string, unknown> } }) {
  const brand = (current.settings.brand || {}) as Record<string, string>;
  const checkout = (current.settings.checkout || {}) as Record<string, unknown>;
  const [logo, setLogo] = useState(shopValue(current.shop, "logo_url"));
  const handle = shopValue(current.shop, "slug") || shopValue(current.shop, "shop_domain") || shopValue(current.shop, "name");

  return (
    <>
      <h2 className="text-[16px] font-semibold">Store Profile Settings</h2>
      <ImageUpload label="Store Logo/Image" hint="Your image needs to be at least 300×300 pixels, preferably a square image." value={logo} kind="logo" name="logo_url" onUrl={setLogo} />
      <Field label="Store Name*">
        <input name="name" defaultValue={shopValue(current.shop, "name")} placeholder="Enter your store name" className={inputClass} />
      </Field>
      <Field label="Store Username*">
        <input name="username" defaultValue={handle} placeholder="username" className={inputClass} readOnly />
      </Field>
      <p className="text-[13px] text-muted">Your store URL: {handle}</p>
      <Field label="E-mail Address">
        <input name="email" type="email" defaultValue={shopValue(current.shop, "email")} className={inputClass} />
      </Field>
      <Field label="Store Description">
        <textarea name="description" defaultValue={brand.description || ""} placeholder="Insert text here..." className={areaClass} maxLength={150} />
      </Field>
      <h2 className="text-[16px] font-semibold">Social Media Details (Visible on Store)</h2>
      <p className="text-[13px] text-muted">Allow your customers find you on the interwebs</p>
      <Field label="Instagram Username"><input name="instagram" defaultValue={brand.instagram || ""} placeholder="username" className={inputClass} /></Field>
      <Field label="Twitter/X Username"><input name="twitter" defaultValue={brand.twitter || ""} placeholder="username" className={inputClass} /></Field>
      <Field label="Facebook URL"><input name="facebook" defaultValue={brand.facebook || ""} placeholder="@username or profile URL" className={inputClass} /></Field>
      <Field label="Youtube Username"><input name="youtube" defaultValue={brand.youtube || ""} placeholder="@username" className={inputClass} /></Field>
      <Field label="TikTok Handle/Username"><input name="tiktok" defaultValue={brand.tiktok || ""} placeholder="@username" className={inputClass} /></Field>
      <Field label="LinkedIn Profile URL"><input name="linkedin" defaultValue={brand.linkedin || ""} placeholder="LinkedIn profile URL" className={inputClass} /></Field>
      <Field label="Pinterest Profile URL"><input name="pinterest" defaultValue={brand.pinterest || ""} placeholder="pinterest.com/username" className={inputClass} /></Field>
      <Field label="Reddit Profile URL"><input name="reddit" defaultValue={brand.reddit || ""} placeholder="reddit.com/user/username" className={inputClass} /></Field>
      <Field label="WhatsApp Number"><input name="whatsapp" defaultValue={brand.whatsapp || ""} placeholder="+234 801 234 5678" className={inputClass} /></Field>
      <h2 className="text-[16px] font-semibold">Yangaa Support Details</h2>
      <p className="text-[13px] text-muted">This is for when we at Yangaa need to reach you, this isn&apos;t public.</p>
      <Field label="Contact Phone Number">
        <input name="phone" defaultValue={shopValue(current.shop, "phone")} placeholder="+234 000 000 0000" className={inputClass} />
      </Field>
      <Field label="City">
        <input name="city" defaultValue={shopValue(current.shop, "city")} className={inputClass} placeholder="Lagos" />
      </Field>
      <h2 className="text-[16px] font-semibold">Miscellaneous Store Settings</h2>
      <h3 className="text-[14px] font-semibold">Store Checkout Settings</h3>
      <Field label="Change the general button CTA on store, default is 'Buy Now'">
        <input name="cta_label" defaultValue={brand.cta_label || ""} placeholder="Buy Now" className={inputClass} />
      </Field>
      <Field label="Transaction Charge">
        <select name="fee_payer" defaultValue={String(checkout.fee_payer || "merchant")} className={inputClass}>
          <option value="merchant">Merchant (Me)</option>
          <option value="customer">Customer</option>
        </select>
      </Field>
      <p className="text-[13px] text-muted">Choose who pays for the Yangaa transaction charge</p>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="collect_phone" defaultChecked={checkout.collect_phone !== false} className="mt-1" /> Collect the customer&apos;s mobile number on store checkout form</label>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="collect_city" defaultChecked={Boolean(checkout.collect_city)} className="mt-1" /> Collect the customer&apos;s Address City on store checkout form</label>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="collect_postcode" defaultChecked={Boolean(checkout.collect_postcode)} className="mt-1" /> Collect the customer&apos;s Post Code on store checkout form</label>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="instant_checkout" defaultChecked={Boolean(checkout.instant_checkout)} className="mt-1" /> Show checkout form immediately a user clicks the &apos;buy&apos; button, this is typically helpful to reduce the amount the clicks the user makes before paying</label>
      <h3 className="text-[14px] font-semibold">Cross-sell Settings</h3>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="cross_sell" defaultChecked={Boolean(checkout.cross_sell)} className="mt-1" /> Enable products cross-sell on store product page (suggest products bought together)</label>
      <h3 className="text-[14px] font-semibold">Tax Settings</h3>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="tax_enabled" defaultChecked={Boolean(checkout.tax_enabled)} className="mt-1" /> Add tax to the customer&apos;s payment on your store</label>
      <Field label="Set Custom Tax Rate (%): Add a tax percentage (1-99%) to all customer payments on the store">
        <input name="tax_rate" defaultValue={String(checkout.tax_rate || "")} className={inputClass} />
      </Field>
      <h3 className="text-[14px] font-semibold">Store Design Settings</h3>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="show_categories" defaultChecked={checkout.show_categories !== false} className="mt-1" /> Show store categories sidebar</label>
      <h3 className="text-[14px] font-semibold">Product Rating Settings</h3>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="ratings" defaultChecked={Boolean(checkout.ratings)} className="mt-1" /> Allow product ratings (after purchase)</label>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="show_ratings" defaultChecked={Boolean(checkout.show_ratings)} className="mt-1" /> Show product ratings on store</label>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="show_ratings_home" defaultChecked={Boolean(checkout.show_ratings_home)} className="mt-1" /> Show ratings on store home</label>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="show_sales_home" defaultChecked={Boolean(checkout.show_sales_home)} className="mt-1" /> Show sales count on store home</label>
      <h3 className="text-[14px] font-semibold">Course & Membership Settings</h3>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="course_comments" defaultChecked={Boolean(checkout.course_comments)} className="mt-1" /> Enable Course & Membership Lecture Comments</label>
      <h3 className="text-[14px] font-semibold">Yangaa Affiliate Network Settings</h3>
      <label className="flex items-start gap-2 text-[14px]"><input type="checkbox" name="affiliate_network" defaultChecked={Boolean(checkout.affiliate_network)} className="mt-1" /> Give every affiliate (from Yangaa&apos;s Affiliate Network) access to all your products with one link</label>
    </>
  );
}
