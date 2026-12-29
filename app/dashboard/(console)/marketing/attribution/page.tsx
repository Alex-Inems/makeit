"use client";

import { MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

export default function AttributionPage() {
  return (
    <div className="mkt-page">
      <MarketingHeader
        title="Attribution"
        subtitle="See how shoppers find this store. Direct visits stay first until ads and pixels are connected."
      />
      <MarketingStats
        items={[
          { label: "Top channel", value: "Direct" },
          { label: "Tracked pixels", value: "0" },
          { label: "Campaigns tagged", value: "0" },
        ]}
      />
      <div className="mkt-card">
        <h2 className="mkt-card-title">Direct is the only channel for now</h2>
        <p className="mkt-card-copy mt-2">
          Share your shop link, coupons, and campaigns. When pixels start firing from the storefront, this page will split visits by source.
        </p>
      </div>
    </div>
  );
}
