"use client";

import { useState } from "react";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export default function Page() {
  const [location, setLocation] = useState("");
  const [fee, setFee] = useState("");

  return (
    <SettingsForm
      title="Delivery Settings"
      stayOnSave
      saveLabel="Save Changes"
      build={(form, current) => ({
        settings: {
          ...current.settings,
          checkout: {
            ...((current.settings.checkout as object) || {}),
            delivery: {
              default_manual: form.get("default_manual") === "on",
              locations: [
                ...((((current.settings.checkout as { delivery?: { locations?: Array<{ location: string; fee: string }> } })?.delivery?.locations) ||
                  []) as Array<{ location: string; fee: string }>),
                ...(String(form.get("location") || "").trim()
                  ? [{ location: String(form.get("location") || "").trim(), fee: String(form.get("fee") || "0") }]
                  : []),
              ],
            },
          },
        },
      })}
    >
      {(current) => {
        const saved = ((current.settings.checkout as { delivery?: { default_manual?: boolean; locations?: Array<{ location: string; fee: string }> } })
          ?.delivery || {}) as { default_manual?: boolean; locations?: Array<{ location: string; fee: string }> };
        return (
          <>
            <h2 className="text-[16px] font-semibold">Manual Delivery</h2>
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" name="default_manual" defaultChecked={saved.default_manual !== false} />
              Set as default shipping method
            </label>
            <h2 className="text-[16px] font-semibold">Add Delivery Locations</h2>
            <p className="text-[13px] text-muted">
              Here, you can set up the fees for delivery in different regions and this would be visible to your clients on checkout.
            </p>
            {(saved.locations || []).map((row) => (
              <p key={row.location} className="text-[14px]">
                {row.location} · NGN {row.fee}
              </p>
            ))}
            <Field label="Delivery Location">
              <input name="location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Enter Location" className={inputClass} />
            </Field>
            <Field label="Delivery Fee">
              <input name="fee" value={fee} onChange={(event) => setFee(event.target.value)} placeholder="Enter Amount" className={inputClass} />
            </Field>
            <p className="text-[13px] text-muted">NGN</p>
          </>
        );
      }}
    </SettingsForm>
  );
}
