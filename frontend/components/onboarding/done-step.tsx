"use client";

import { useEffect, useState } from "react";
import { MakeitMark } from "@/components/admin/icons";
import { ShareShop } from "@/components/admin/share-shop";
import { isMobileEnterClient, postAuthPath } from "@/lib/auth/enter";
import { readJson } from "@/lib/http/json";

export function DoneStep({ storeName, website }: { storeName: string; website: string }) {
  const [verified, setVerified] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    void fetch("/api/auth/verify-email")
      .then((res) => readJson(res, { verified: true, email: "" }))
      .then((json) => {
        setVerified(Boolean(json.verified));
        setEmail(json.email || "");
      })
      .catch(() => setVerified(true));
  }, []);

  if (verified === false) {
    return (
      <main className="onboard">
        <div className="onboard-card onboard-done">
          <div className="onboard-mark">
            <MakeitMark fill="#1E40AF" />
            <span>Yangaa</span>
          </div>
          <p className="onboard-step">Almost there</p>
          <h1 className="onboard-title">{storeName.trim() || "Your shop"} is ready</h1>
          <p className="onboard-hint">
            Verify {email ? <strong>{email}</strong> : "your email"} to start selling. You stay signed in — this only unlocks live products.
          </p>
          <div className="onboard-actions">
            <a className="onboard-next" href="/dashboard/verify-email?from=/dashboard">
              Verify email
            </a>
            <a className="onboard-back" href={postAuthPath("/dashboard", isMobileEnterClient())}>
              Go to Home
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="onboard">
      <div className="onboard-card onboard-done">
        <div className="onboard-mark">
          <MakeitMark fill="#1E40AF" />
          <span>Yangaa</span>
        </div>
        <p className="onboard-step">You did it</p>
        <h1 className="onboard-title">{storeName.trim() || "Your shop"} is open</h1>
        <p className="onboard-hint">People can visit your shop, tap WhatsApp, and buy. You can add more items any time.</p>
        <div className="onboard-share">
          <ShareShop url={website} name={storeName.trim() || "my shop"} />
        </div>
        <div className="onboard-actions">
          <a className="onboard-next" href={website}>
            See shop
          </a>
          <a className="onboard-back" href={postAuthPath("/dashboard", isMobileEnterClient())}>
            Go to Home
          </a>
        </div>
      </div>
    </main>
  );
}
