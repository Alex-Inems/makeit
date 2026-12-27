"use client";

import { useState } from "react";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSaved("");
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        current: String(form.get("current") || ""),
        next: String(form.get("next") || ""),
        confirm: String(form.get("confirm") || ""),
        sign_out_others: form.get("sign_out_others") === "on",
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(String(json.error || "Could not change password"));
      return;
    }
    setSaved("Password updated");
    event.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl space-y-4">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Password Settings</h1>
      <h2 className="text-[16px] font-semibold">Update your password</h2>
      {saved ? <p className="text-[13px] text-[#1b5e20]">{saved}</p> : null}
      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      <Field label="Current Password">
        <input name="current" type="password" placeholder="Current password" className={inputClass} required />
      </Field>
      <Field label="New Password">
        <input name="next" type="password" placeholder="New password" className={inputClass} required minLength={8} maxLength={48} />
      </Field>
      <p className="text-[13px] text-muted">8 to 48 characters, and different from your current password.</p>
      <Field label="Confirm New Password">
        <input name="confirm" type="password" placeholder="Confirm new password" className={inputClass} required />
      </Field>
      <label className="flex items-start gap-2 text-[14px]">
        <input type="checkbox" name="sign_out_others" className="mt-1" />
        <span>
          Sign out my other devices
          <span className="block text-[13px] text-muted">This device stays signed in.</span>
        </span>
      </label>
      <button type="submit" disabled={busy} className="h-11 rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white">
        {busy ? "Saving…" : "Change Password"}
      </button>
    </form>
  );
}
