"use client";

import { useEffect, useState } from "react";
import { PayoutBank, type PayoutBankAccount } from "@/components/admin/payout-bank";

export default function Page() {
  const [banks, setBanks] = useState<PayoutBankAccount[]>([]);
  const [accountReady, setAccountReady] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/payments/payout", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((json) => {
        setBanks(Array.isArray(json.banks) ? json.banks : []);
        setAccountReady(Boolean(json.account_ready));
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Payout bank</h1>
      <p className="mt-1 text-[14px] text-[#667085]">This is the bank Bachs has on file for this store. Withdrawals go there.</p>
      <div className="mt-6">
        <PayoutBank banks={banks} accountReady={accountReady} />
      </div>
    </div>
  );
}
