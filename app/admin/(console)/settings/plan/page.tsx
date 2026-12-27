"use client";

import { useEffect, useState } from "react";

const PLANS = [
  {
    name: "Starter",
    price: "Free",
    blurb: "YES, IT'S FREE FOREVER!, with the Starter plan, you can get started selling any kind of product on Yangaa for Free.",
  },
  {
    name: "Pro",
    price: "₦12,000.00 /month",
    blurb: "Host your courses & webinar replay videos & files, directly on Yangaa, prevent theft and 10X your sales with our more robust features and integrations.",
    includes: [
      "Everything in Starter Plan",
      "Unlimited products",
      "Upload up to 10 courses (Unlimited videos)",
      "Priority support",
      "Pay what you want product",
      "Zapier",
      "Sell with Affiliates - Unlimited",
      "Coupons - Unlimited",
      "Custom Domain",
      "Upselling",
      "Custom subdomain",
      "Sales Pages/Landing Pages - Unlimited",
    ],
  },
  { name: "Turbo", price: "₦22,500.00 /month", blurb: "Supercharge your Yangaa experience; host more courses, webinar replays, and host membership sites." },
  { name: "TurboPlus", price: "₦50,000.00 /month", blurb: "For power creators that have a lot of courses and memberships to sell, now you can do so much more!" },
  { name: "ENTERPRISE", price: "Custom", blurb: "Custom" },
];

export default function Page() {
  const [interval, setInterval] = useState("Monthly");
  const [plan, setPlan] = useState("trial");

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => setPlan(String(json.shop?.plan || "trial")))
      .catch(() => undefined);
  }, []);

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Plans & Pricing</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {["Monthly", "Quarterly", "Bi-annual", "Yearly"].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setInterval(item)}
            className={`rounded-full px-4 py-2 text-[14px] ${interval === item ? "bg-[#ff751f] text-white" : "border border-[#ece7f2] bg-white"}`}
          >
            {item}
          </button>
        ))}
        <span className="inline-flex items-center rounded-full border border-[#ece7f2] bg-white px-4 py-2 text-[14px]">Currency: NGN</span>
      </div>
      <p className="mt-3 text-[13px] text-muted">Current plan: {plan}</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {PLANS.map((item) => (
          <article key={item.name} className="rounded-2xl border border-[#ece7f2] bg-white p-5">
            <h2 className="text-[20px] font-semibold">{item.name}</h2>
            <p className="mt-2 text-[14px] text-[#667085]">{item.blurb}</p>
            <p className="mt-4 text-[22px] font-semibold">{item.price}</p>
            {item.includes ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-[#344054]">
                {item.includes.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : null}
            <button type="button" className="mt-5 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white">
              {item.name === "ENTERPRISE" ? "Contact sales" : "Select plan"}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
