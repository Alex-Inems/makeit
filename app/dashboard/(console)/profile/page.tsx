"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { settingsGroups } from "@/lib/admin/nav";
import { readJson } from "@/lib/http/json";

export default function ProfilePage() {
  const [email, setEmail] = useState("");
  const [verified, setVerified] = useState<boolean | null>(null);

  useEffect(() => {
    void fetch("/api/auth/verify-email")
      .then((res) => readJson(res, { email: "", verified: false }))
      .then((json) => {
        setEmail(json.email || "");
        setVerified(Boolean(json.verified));
      })
      .catch(() => setVerified(false));
  }, []);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Profile</h1>

      <section className="mt-6">
        <h2 className="mb-2 text-[13px] font-semibold tracking-wide text-[#98a2b3] uppercase">User verification</h2>
        <div className="overflow-hidden rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
          {verified === null ? (
            <p className="text-[14px] text-[#667085]">Checking verification…</p>
          ) : verified ? (
            <>
              <p className="font-medium text-[#1d2433]">Email verified</p>
              <p className="mt-1 text-[13px] text-[#667085]">{email || "Your email"} is confirmed. You can publish products.</p>
            </>
          ) : (
            <>
              <p className="font-medium text-[#1d2433]">Verify your email</p>
              <p className="mt-1 text-[13px] text-[#667085]">
                Confirm {email || "your email"} so you can publish products. You stay signed in.
              </p>
              <Link
                href="/dashboard/verify-email?from=/dashboard/profile"
                className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#ff751f] px-4 text-[14px] font-semibold text-white"
              >
                Verify email
              </Link>
            </>
          )}
        </div>
      </section>

      <div className="mt-6 space-y-6">
        <h2 className="text-[13px] font-semibold tracking-wide text-[#98a2b3] uppercase">Settings</h2>
        {settingsGroups.map((group) => (
          <section key={group.label}>
            <h2 className="mb-2 text-[13px] font-semibold tracking-wide text-[#98a2b3] uppercase">{group.label}</h2>
            <div className="overflow-hidden rounded-2xl border border-[#ece7f2] bg-white">
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-16 items-center justify-between gap-3 border-b border-[#ece7f2] px-4 py-3 last:border-b-0 hover:bg-[#faf8fb]"
                >
                  <span>
                    <span className="flex items-center gap-2 font-medium text-[#1d2433]">
                      {item.label}
                      {item.badge ? (
                        <span className="rounded-full bg-[#fff1e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#ff751f]">{item.badge}</span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-[#667085]">{item.hint}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
        <button
          type="button"
          className="flex min-h-14 w-full items-center rounded-2xl border border-[#ece7f2] bg-white px-4 py-3 text-left font-medium hover:bg-[#faf8fb]"
          onClick={() => {
            void fetch("/api/auth/logout", { method: "POST" }).then(() => {
              window.location.href = "/dashboard/login";
            });
          }}
        >
          Log out
        </button>
      </div>
    </div>
  );
}
