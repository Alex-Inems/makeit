"use client";

import { SettingsForm } from "@/components/admin/settings-form";

const CHECKS = [
  { group: "Customer Emails", items: [{ name: "customer_receipts", label: "Send email receipts to customers for their purchase" }] },
  {
    group: "Merchant Emails",
    items: [
      { name: "sale_email", label: "Receive email notifications for each sale" },
      { name: "sub_cancel", label: "Receive email notifications for cancelled subscriptions" },
      { name: "sub_fail", label: "Receive email notifications for failed subscription charge attempts." },
    ],
  },
  {
    group: "Referral Link Emails",
    items: [
      { name: "affiliate_signup", label: "Receive email notifications when user registers using your affiliate link" },
      { name: "affiliate_paid", label: "Receive email notifications when commission is paid to your wallet" },
    ],
  },
  {
    group: "Automatic Follow up Emails",
    items: [
      { name: "abandon_followup", label: "Enable automated follow up emails for abandoned transactions" },
      { name: "abandon_me", label: "Email me details of abandoned transactions" },
      { name: "abandon_customer", label: "Send customers automated follow up for abandoned transactions" },
    ],
  },
  { group: "Product Rating Emails", items: [{ name: "rating_email", label: "Receive email notification when product is rated" }] },
  {
    group: "Course & Membership Course Comment Emails",
    items: [
      { name: "course_comment", label: "Receive email notification on comments" },
      { name: "course_reply", label: "Receive email notification on comments reply" },
    ],
  },
  {
    group: "Affiliate Network Emails",
    items: [
      { name: "affiliate_mine", label: "Receive email notifications when new affiliate is added by me" },
      { name: "affiliate_network", label: "Receive email notifications when new affiliate is added from the affiliate network" },
    ],
  },
];

export default function Page() {
  return (
    <SettingsForm
      title="Email Preference Settings"
      subtitle="Decide the emails that go to you and your customers."
      stayOnSave
      saveLabel="Update Settings"
      build={(form, current) => {
        const email_preferences: Record<string, boolean> = {};
        for (const group of CHECKS) {
          for (const item of group.items) email_preferences[item.name] = form.get(item.name) === "on";
        }
        return {
          settings: {
            ...current.settings,
            notifications: { ...((current.settings.notifications as object) || {}), email_preferences },
          },
        };
      }}
    >
      {(current) => {
        const saved = ((current.settings.notifications as { email_preferences?: Record<string, boolean> } | undefined)?.email_preferences ||
          {}) as Record<string, boolean>;
        return (
          <>
            <h2 className="text-[16px] font-semibold">Email Settings</h2>
            {CHECKS.map((group) => (
              <div key={group.group} className="space-y-2">
                <h3 className="text-[14px] font-semibold">{group.group}</h3>
                {group.items.map((item) => (
                  <label key={item.name} className="flex items-start gap-2 text-[14px]">
                    <input type="checkbox" name={item.name} defaultChecked={saved[item.name] !== false} className="mt-1" />
                    {item.label}
                  </label>
                ))}
              </div>
            ))}
          </>
        );
      }}
    </SettingsForm>
  );
}
