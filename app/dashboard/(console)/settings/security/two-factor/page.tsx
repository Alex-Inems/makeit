"use client";

import { useState } from "react";

export default function Page() {
  const [note, setNote] = useState("");
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Security Settings</h1>
      <p className="mt-2 text-[15px] text-[#667085]">Manage how you sign in and protect sensitive actions on your account.</p>
      <section className="mt-6 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold">Setup Two-factor authentication</h2>
          <span className="text-[13px] text-[#667085]">Not Enabled</span>
        </div>
        <p className="mt-2 text-[14px] text-[#667085]">
          Protect withdrawals and bank account changes with a time-based one-time password from any authenticator app.
        </p>
        <button
          type="button"
          className="mt-4 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white"
          onClick={() => setNote("Two-factor authentication is not enabled on this store yet.")}
        >
          Enable 2FA
        </button>
        {note ? <p className="mt-3 text-[13px] text-muted">{note}</p> : null}
        <div className="mt-5 text-[14px] text-[#344054]">
          <p className="font-medium">Notice:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Required to withdraw funds</li>
            <li>Required to change your bank account</li>
            <li>Works with any authenticator app (e.g. Google Authenticator, Microsoft Authenticator).</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
