"use client";

import { useEffect, useState } from "react";
import { MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

export default function Page() {
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");

  useEffect(() => {
    setLink(`${window.location.origin}/dashboard/signup`);
  }, []);

  return (
    <div className="mkt-page">
      <MarketingHeader
        eyebrow="Grow"
        title="Refer & Earn"
        subtitle="Invite other sellers to Yangaa. Share your signup link and grow the community together."
      />
      <MarketingStats
        items={[
          { label: "Invites sent", value: "—" },
          { label: "Joined", value: "0" },
          { label: "Rewards", value: "Coming" },
        ]}
      />
      <section className="mkt-card">
        <h2 className="mkt-card-title">Your invite link</h2>
        <p className="mkt-card-copy mt-2">Send this to creators who want their own shop.</p>
        <div className="mkt-share">
          <p className="min-w-0 flex-1 truncate text-[14px] text-[#1d2433]">{link || "Your invite link"}</p>
          <button
            type="button"
            className="mkt-cta"
            onClick={() => {
              const href = link || `${window.location.origin}/dashboard/signup`;
              void navigator.clipboard.writeText(href).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? "Copied" : "Copy invite"}
          </button>
        </div>
      </section>
    </div>
  );
}
