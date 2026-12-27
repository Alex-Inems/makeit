"use client";

import { useEffect, useState } from "react";
import { storefrontPath } from "@/lib/shop/url";
import { Button, Card, EmptyState, PageHeader } from "@/components/admin/ui";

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
    <div>
      <PageHeader title="Show Love" subtitle="Let people support your store. Tell us about yourself and set your thank you note." />
      <Card>
        {link ? (
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 truncate text-[13px] text-ink">{link}</p>
            <Button
              onClick={() => {
                void navigator.clipboard.writeText(link).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              {copied ? "Copied" : "Copy shop link"}
            </Button>
          </div>
        ) : (
          <EmptyState title="No tips yet" description="Share your shop link so people can show love." />
        )}
      </Card>
    </div>
  );
}
