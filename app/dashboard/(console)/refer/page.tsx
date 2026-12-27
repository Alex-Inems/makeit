"use client";

import { useEffect, useState } from "react";
import { Button, Card, PageHeader } from "@/components/admin/ui";

export default function Page() {
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");

  useEffect(() => {
    setLink(`${window.location.origin}/dashboard/signup`);
  }, []);

  return (
    <div>
      <PageHeader title="Refer & Earn" subtitle="Invite other creators to Yangaa, earn rewards for successful referrals, and grow together." />
      <Card>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 truncate text-[13px] text-ink">{link || "Your invite link"}</p>
          <Button
            onClick={() => {
              const href = `${window.location.origin}/dashboard/signup`;
              void navigator.clipboard.writeText(href).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? "Copied" : "Copy invite link"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
