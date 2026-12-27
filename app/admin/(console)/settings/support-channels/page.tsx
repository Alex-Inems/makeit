"use client";

import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

const CHANNELS = [
  { name: "facebook", label: "Facebook", placeholder: "https://facebook.com/" },
  { name: "twitter", label: "X (Formerly Twitter)", placeholder: "https://twitter.com/" },
  { name: "instagram", label: "Instagram", placeholder: "https://instagram.com/" },
  { name: "telegram", label: "Telegram", placeholder: "https://t.me/" },
  { name: "email", label: "Email Address", placeholder: "setup email" },
  { name: "whatsapp", label: "Whatsapp", placeholder: "setup whatsapp" },
  { name: "phone", label: "Phone Number", placeholder: "setup phone" },
];

export default function Page() {
  return (
    <SettingsForm
      title="Support Channel Settings"
      subtitle="Set up support channels through which your customers can reach out to you for enquires."
      stayOnSave
      saveLabel="Update Settings"
      build={(form, current) => {
        const support_channels: Record<string, string> = {};
        for (const channel of CHANNELS) support_channels[channel.name] = String(form.get(channel.name) || "");
        return {
          settings: {
            ...current.settings,
            brand: { ...((current.settings.brand as object) || {}), support_channels },
          },
        };
      }}
    >
      {(current) => {
        const brand = (current.settings.brand || {}) as { support_channels?: Record<string, string>; whatsapp?: string };
        const saved = (brand.support_channels || {}) as Record<string, string>;
        const fallback: Record<string, string> = {
          whatsapp: brand.whatsapp || shopValue(current.shop, "phone"),
          phone: shopValue(current.shop, "phone"),
          email: shopValue(current.shop, "email") || current.account?.email || "",
        };
        return (
          <>
            {CHANNELS.map((channel) => {
              const value = saved[channel.name] || fallback[channel.name] || "";
              return (
              <div key={channel.name} className="rounded-xl border border-line p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="font-medium">{channel.label}</p>
                  <span className="text-[12px] text-muted">{value ? "Connected" : "Disconnected · Not Setup"}</span>
                </div>
                <Field label={channel.label}>
                  <input name={channel.name} defaultValue={value} placeholder={channel.placeholder} className={inputClass} />
                </Field>
                {channel.name === "email" ? <p className="mt-1 text-[12px] text-muted">Also used as the reply-to address on customer receipts</p> : null}
              </div>
              );
            })}
          </>
        );
      }}
    </SettingsForm>
  );
}
