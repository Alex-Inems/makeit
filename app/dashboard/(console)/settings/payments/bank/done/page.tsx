"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function BankDonePage() {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setTimeout(() => router.replace("/dashboard/settings/payments"), 1200);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <div className="mx-auto max-w-lg space-y-3 py-10 text-center">
      <p className="text-[15px] font-medium">Back from bank setup</p>
      <p className="text-[13px] text-muted">
        Returning here does not confirm the bank. Get paid updates when the bank is approved.
      </p>
      <Link href="/dashboard/settings/payments" className="text-[13px] font-medium text-accent">
        Open Get paid
      </Link>
    </div>
  );
}
