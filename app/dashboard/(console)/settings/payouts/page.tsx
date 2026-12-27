"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Page() {
  const [approved, setApproved] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => setApproved(Boolean(json.bachs?.bank_approved)))
      .catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Payout/ Bank Settings</h1>
      <section className="mt-6 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[16px] font-semibold">General Payout Settings</h2>
        <p className="mt-1 text-[14px] text-[#667085]">Modify your payout settings.</p>
        <p className="mt-4 text-[13px] font-medium">Payout Schedule</p>
        <p className="mt-1 text-[15px]">Manual</p>
        <p className="mt-2 text-[14px] text-[#667085]">
          Payouts will be settled to your Yangaa wallet and you can withdraw it at any time from your wallets page.
        </p>
        {!approved ? <p className="mt-2 text-[14px] text-[#667085]">Add a payout account to choose a settlement schedule.</p> : null}
      </section>
      <section className="mt-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[16px] font-semibold">Payout Accounts</h2>
        <p className="mt-1 text-[14px] text-[#667085]">Where we will send you the money.</p>
        <p className="mt-3 text-[14px]">
          {approved
            ? "Bank approved. Naira payouts go to this destination as each sale settles."
            : "Not Configured! Choose your country to add a payout account. Your payout currency follows the country."}
        </p>
        <Link href="/dashboard/settings/payments" className="mt-4 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white">
          Add payout account
        </Link>
      </section>
    </div>
  );
}
