"use client";

import { useEffect, useState } from "react";
import { storefrontPath } from "@/lib/shop/url";
import { MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

export default function Page() {
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/bootstrap")
      .then((res) => res.json())
      .then((json) => {
        const shop = json.shop as { primary_domain?: string; shop_domain?: string } | undefined;
        if (shop) setLink(storefrontPath(shop, "", window.location.host));
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="mkt-page">
      <MarketingHeader
        eyebrow="Grow"
        title="Show Love"
        subtitle="Give fans an easy way to tip the shop. Share the store link anywhere you already talk to them."
      />
      <MarketingStats
        items={[
          { label: "Tips", value: "0" },
          { label: "Supporters", value: "0" },
          { label: "Link", value: link ? "Ready" : "—" },
        ]}
      />
      <section className="mkt-card">
        <h2 className="mkt-card-title">Your shop link</h2>
        <p className="mkt-card-copy mt-2">This is the link people use to visit the store and show love.</p>
        <div className="mkt-share">
          <p className="min-w-0 flex-1 truncate text-[14px] text-[#1d2433]">{link || "Loading shop link…"}</p>
          <button
            type="button"
            className="mkt-cta"
            disabled={!link}
            onClick={() => {
              void navigator.clipboard.writeText(link).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      </section>
    </div>
  );
}
