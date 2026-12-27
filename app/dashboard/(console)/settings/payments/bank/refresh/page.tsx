"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function BankRefreshPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/payments/payout-link", { method: "POST" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not refresh bank setup");
        if (!json.url) throw new Error("Bank setup link is missing");
        window.location.href = String(json.url);
      })
      .catch((err: Error) => {
        setError(err.message);
        window.setTimeout(() => router.replace("/dashboard/settings/payments"), 2500);
      });
  }, [router]);

  return (
    <div className="mx-auto max-w-lg py-10 text-center">
      <p className="text-[15px] font-medium">{error || "Opening bank setup…"}</p>
    </div>
  );
}
