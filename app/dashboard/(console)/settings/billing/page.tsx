"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Page() {
  const [plan, setPlan] = useState("starter");

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => setPlan(String(json.shop?.plan || "starter")))
      .catch(() => undefined);
  }, []);

  const paid = plan && plan !== "trial" && plan !== "starter";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Billings</h1>
      <p className="mt-2 text-[15px] text-[#667085]">Your Yangaa plan, renewal and invoices</p>
      <section className="mt-6 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[16px] font-semibold">Manage Subscription</h2>
        <p className="mt-1 text-[14px] text-[#667085]">Your Yangaa plan, its renewal and the card it charges.</p>
        {paid ? (
          <p className="mt-4 text-[15px] font-medium capitalize">{plan}</p>
        ) : (
          <>
            <p className="mt-4 text-[16px] font-semibold">No Active Subscription</p>
            <p className="mt-2 text-[14px] text-[#667085]">
              You do not have an active subscription plan. Upgrade to unlock more products, courses, sales pages and integrations.
            </p>
          </>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/dashboard/settings/plan" className="inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white">
            Upgrade Subscription
          </Link>
          <Link href="/dashboard/settings/plan" className="inline-flex h-11 items-center text-[15px] font-medium text-[#ff751f]">
            See all plans & pricing
          </Link>
        </div>
      </section>
    </div>
  );
}
