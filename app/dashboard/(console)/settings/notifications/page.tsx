"use client";

import { SettingsForm } from "@/components/admin/settings-form";

const GROUPS = [
  {
    title: "Sales and payments",
    hint: "Choose which sales, payment and subscription updates you receive.",
    sections: [
      {
        label: "SALES",
        items: [
          { name: "new_sale", title: "New sale", hint: "When a customer buys one of your products." },
          { name: "abandoned_cart", title: "Abandoned cart", hint: "Follow-ups on carts customers left without paying." },
          { name: "approvals", title: "Approval requests", hint: "When a customer submits a purchase approval request." },
        ],
      },
      {
        label: "MONEY",
        items: [
          { name: "refund", title: "Refund processed", hint: "When a refund on one of your sales is processed." },
          { name: "payout_start", title: "Payout initiated", hint: "When a payout to your bank account starts." },
          { name: "payout_updates", title: "Payout updates", hint: "When a payout is processing, completed, failed or held." },
          { name: "chargeback", title: "Chargeback updates", hint: "Get notified when a customer disputes a payment and when the dispute is resolved." },
        ],
      },
      {
        label: "SUBSCRIPTIONS",
        items: [
          { name: "sub_cancel", title: "Customer subscription cancelled or failed charge", hint: "When a subscription is cancelled, expires or a charge fails." },
          { name: "membership", title: "Membership renewals", hint: "When a community membership renews or a renewal fails." },
        ],
      },
    ],
  },
  {
    title: "Products",
    hint: "Courses, bookings, communities, and reviews and comments.",
    sections: [
      { label: "INVENTORY", items: [{ name: "stock", title: "Stock alerts", hint: "When stock is running low, or a product or ticket sells out." }] },
      {
        label: "COURSES",
        items: [
          { name: "course_updates", title: "Course updates", hint: "New lessons, live classes, certificates and announcements in your courses." },
          { name: "quiz", title: "Quiz results", hint: "Quiz results, retake requests and feedback in your courses." },
        ],
      },
      { label: "BOOKINGS", items: [{ name: "booking", title: "Booking cancelled or rescheduled", hint: "Changes to your calendar." }] },
      {
        label: "COMMUNITY",
        items: [
          { name: "community_join", title: "New member or payment received", hint: "When someone joins or pays for one of your communities." },
          { name: "rsvp", title: "Event RSVPs", hint: "When members RSVP to your community events." },
          { name: "polls", title: "Community polls", hint: "When one of your community polls ends, with its results." },
        ],
      },
      { label: "REVIEWS AND COMMENTS", items: [{ name: "reviews", title: "Reviews and comments", hint: "When a customer rates a product or comments on a course." }] },
    ],
  },
  {
    title: "Affiliates",
    hint: "Updates about the affiliates promoting your products.",
    sections: [{ label: "AFFILIATES", items: [{ name: "affiliate_added", title: "Affiliate added", hint: "When an affiliate is added to your products." }] }],
  },
  {
    title: "Account",
    hint: "Your account, security and verification. Applies to all your stores.",
    sections: [
      { label: "SECURITY", items: [{ name: "security", title: "Account and security", hint: "Sign-ins and important changes to your account." }] },
      {
        label: "ACCOUNT",
        items: [
          { name: "csv", title: "CSV export ready", hint: "When an export you requested is ready to download." },
          { name: "api_key", title: "API key created or revoked", hint: "Changes to your API keys." },
        ],
      },
      { label: "COMPLIANCE", items: [{ name: "kyc", title: "KYC submitted or abandoned", hint: "Reminders about your identity verification." }] },
    ],
  },
];

export default function Page() {
  return (
    <SettingsForm
      title="Notifications"
      subtitle="Which alerts you get and where"
      stayOnSave
      saveLabel="Update Settings"
      build={(form, current) => {
        const alerts: Record<string, { in_app: boolean; email: boolean }> = {};
        for (const group of GROUPS) {
          for (const section of group.sections) {
            for (const item of section.items) {
              alerts[item.name] = { in_app: form.get(`${item.name}_inapp`) === "on", email: form.get(`${item.name}_email`) === "on" };
            }
          }
        }
        return { settings: { ...current.settings, notifications: { ...((current.settings.notifications as object) || {}), alerts } } };
      }}
    >
      {(current) => {
        const saved = ((current.settings.notifications as { alerts?: Record<string, { in_app?: boolean; email?: boolean }> } | undefined)?.alerts ||
          {}) as Record<string, { in_app?: boolean; email?: boolean }>;
        return (
          <>
            {GROUPS.map((group) => (
              <section key={group.title} className="space-y-3">
                <h2 className="text-[16px] font-semibold">{group.title}</h2>
                <p className="text-[13px] text-muted">{group.hint}</p>
                {group.sections.map((section) => (
                  <div key={section.label} className="space-y-2">
                    <div className="grid grid-cols-[1fr_auto_auto] gap-3 text-[11px] font-semibold tracking-wide text-[#98a2b3]">
                      <span>{section.label}</span>
                      <span>IN-APP</span>
                      <span>EMAIL</span>
                    </div>
                    {section.items.map((item) => (
                      <div key={item.name} className="grid grid-cols-[1fr_auto_auto] items-start gap-3">
                        <div>
                          <p className="text-[14px] font-medium">{item.title}</p>
                          <p className="text-[12px] text-muted">{item.hint}</p>
                        </div>
                        <input type="checkbox" name={`${item.name}_inapp`} defaultChecked={saved[item.name]?.in_app !== false} />
                        <input type="checkbox" name={`${item.name}_email`} defaultChecked={saved[item.name]?.email !== false} />
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </>
        );
      }}
    </SettingsForm>
  );
}
