"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const TABS = ["All", "Tracking & Ads", "Email Marketing", "Courses & Bookings", "Messaging", "Automation", "Developer"];

const APPS = [
  { slug: "api-key", tab: "Developer", badge: "", title: "Third Party API Key", body: "Use this key to integrate Yangaa with external applications and services." },
  { slug: "zapier", tab: "Automation", badge: "NEW", title: "Zapier", body: "Automate your store with thousands of apps, connected with your API key." },
  { slug: "webhooks", tab: "Developer", badge: "NEW", title: "Custom Webhooks", body: "Send sales, refunds and subscription changes to your own servers, signed and retried." },
  { slug: "ai-assistants", tab: "Developer", badge: "NEW", title: "AI Assistants", body: "Let Claude, ChatGPT and other AI apps read your store." },
  { slug: "facebook-pixel", tab: "Tracking & Ads", badge: "Improved", title: "Facebook Pixel", body: "Track purchases and visitor activity on your store to optimize your Facebook and Instagram ad campaigns." },
  { slug: "google-tag-manager", tab: "Tracking & Ads", badge: "", title: "Google Tag Manager", body: "Add and manage all your tracking scripts on your checkout pages without writing any code." },
  { slug: "tiktok-pixel", tab: "Tracking & Ads", badge: "Improved", title: "TikTok Pixel", body: "Track purchases and visitor activity on your store to optimize your TikTok ad campaigns." },
  { slug: "convertkit", tab: "Email Marketing", badge: "", title: "Kit", body: "Automatically add the email address of your buyers to a Kit list." },
  { slug: "sendpulse", tab: "Email Marketing", badge: "", title: "SendPulse", body: "Automatically add the email address of your buyers to a SendPulse list." },
  { slug: "mailerlite", tab: "Email Marketing", badge: "", title: "MailerLite", body: "Automatically add the email address of your buyers to a MailerLite list." },
  { slug: "kartra", tab: "Email Marketing", badge: "", title: "Kartra", body: "Automatically add the email address of your buyers to a Kartra list and run an automation on that list." },
  { slug: "thinkific", tab: "Courses & Bookings", badge: "NEW", title: "Thinkific", body: "Connect your Thinkific account to automatically enroll buyers in your courses." },
  { slug: "mailchimp", tab: "Email Marketing", badge: "", title: "Mailchimp", body: "Automatically add the email address of your buyers to your Mailchimp." },
  { slug: "bookings-calendar", tab: "Courses & Bookings", badge: "NEW", title: "Bookings Calendar", body: "Sync your bookings to Google or Outlook calendar and let buyers schedule sessions with you." },
  { slug: "telegram", tab: "Messaging", badge: "", title: "Telegram", body: "Seamlessly connect your Telegram account and automate group access for your buyers." },
  { slug: "flodesk", tab: "Email Marketing", badge: "", title: "Flodesk", body: "Automatically add the email address of your buyers to a Flodesk segment, based on their cart and purchase activity." },
];

export default function Page() {
  const [tab, setTab] = useState("All");
  const [connected, setConnected] = useState<Record<string, boolean>>({});
  const visible = useMemo(() => APPS.filter((app) => tab === "All" || app.tab === tab), [tab]);

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => {
        const integrations = (json.settings?.brand?.integrations || {}) as Record<string, { enabled?: boolean }>;
        const next: Record<string, boolean> = {};
        for (const app of APPS) {
          const key = app.slug === "facebook-pixel" ? "meta" : app.slug === "ai-assistants" ? "api-key" : app.slug;
          next[app.slug] = Boolean(integrations[key] && integrations[key].enabled !== false);
        }
        setConnected(next);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Integration</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`rounded-full px-4 py-2 text-[14px] ${tab === item ? "bg-[#ff751f] text-white" : "border border-[#ece7f2] bg-white"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <p className="mt-5 text-[14px] text-[#667085]">Available Integrations {visible.length}</p>
      <p className="text-[14px] text-[#667085]">Connect more tools to track, email and grow your sales.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {visible.map((app) => (
          <Link key={app.slug} href={`/dashboard/settings/apps/${app.slug}`} className="rounded-2xl border border-[#ece7f2] bg-white p-4 hover:bg-[#faf8fb]">
            {connected[app.slug] ? <span className="rounded-full bg-[#ecfdf3] px-1.5 py-0.5 text-[10px] font-semibold text-[#027a48]">Connected</span> : null}
            {app.badge ? <span className="ml-2 rounded-full bg-[#fff1e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#ff751f]">{app.badge}</span> : null}
            <h2 className="mt-2 text-[16px] font-semibold">{app.title}</h2>
            <p className="mt-1 text-[13px] text-[#667085]">{app.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
