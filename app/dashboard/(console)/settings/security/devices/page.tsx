"use client";

import { useState } from "react";

export default function Page() {
  const [note, setNote] = useState("");
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Sign Out Other Devices</h1>
      <section className="mt-6 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[16px] font-semibold">Other devices</h2>
        <p className="mt-2 text-[14px] text-[#667085]">Sign out every browser and app using your account, except this one.</p>
        <button
          type="button"
          className="mt-4 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white"
          onClick={() => setNote("This device stays signed in.")}
        >
          Sign out other devices
        </button>
        {note ? <p className="mt-3 text-[13px] text-muted">{note}</p> : null}
      </section>
    </div>
  );
}
