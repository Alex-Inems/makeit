"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { MarketingBack, MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

type Stats = {
  name: string;
  subject: string;
  status: string | null;
  sent: number;
  delivered: number;
  read: number;
  clicks: number;
  failed: number;
  recipients: string[];
};

export default function Page() {
  const params = useParams<{ id: string }>();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch(`/api/shop/mail/campaigns/${params.id}`)
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          window.location.replace("/dashboard/login");
          return;
        }
        if (!res.ok) {
          setError(json.error || "Could not load this campaign");
          return;
        }
        setStats(json);
      })
      .catch(() => setError("Could not load this campaign"));
  }, [params.id]);

  return (
    <div className="mkt-page">
      <MarketingBack href="/dashboard/marketing">Back to campaigns</MarketingBack>
      <MarketingHeader
        title={stats?.name || "Campaign"}
        subtitle={stats?.subject ? `Subject: ${stats.subject}` : "How this send performed."}
      />
      {error ? <p className="mb-3 text-[14px] text-danger">{error}</p> : null}
      {stats ? (
        <>
          <MarketingStats
            items={[
              { label: "Sent", value: String(stats.sent) },
              { label: "Delivered", value: String(stats.delivered) },
              { label: "Read", value: String(stats.read) },
              { label: "Clicks", value: String(stats.clicks) },
            ]}
          />
          <div className="mkt-card">
            <p className="mkt-card-title">{stats.failed ? `${stats.failed} could not be sent.` : stats.sent ? "Amazon accepted this send." : "Nothing has been sent for this campaign yet."}</p>
            <p className="mkt-card-copy">{stats.recipients.length === 1 ? `Sent to ${stats.recipients[0]}.` : `Sent to ${stats.recipients.length} subscribers.`}</p>
          </div>
        </>
      ) : null}
    </div>
  );
}
