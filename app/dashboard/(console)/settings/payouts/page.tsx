"use client";

import { useEffect, useState } from "react";
import { PayoutBank } from "@/components/admin/payout-bank";

export default function Page() {
  const [approved, setApproved] = useState(false);
  const [accountReady, setAccountReady] = useState(false);
  const [label, setLabel] = useState("your bank");

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => {
        const payments = json.settings?.payments || {};
        setApproved(Boolean(json.bachs?.bank_approved || payments.bachs_payout_destination_status === "approved"));
        setAccountReady(Boolean(json.bachs?.account_configured || payments.bachs_account_id));
        const bank = [payments.bank_name, payments.account_number].filter(Boolean).join(" · ");
        if (bank) setLabel(bank);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Payout bank</h1>
      <p className="mt-1 text-[14px] text-[#667085]">Bachs pays settled sales to the account you add here.</p>
      <div className="mt-6">
        <PayoutBank approved={approved} accountReady={accountReady} label={label} />
      </div>
    </div>
  );
}
