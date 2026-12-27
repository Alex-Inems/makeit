"use client";

import { ResourceIndex } from "@/components/admin/resource-index";
import { Card, PageHeader } from "@/components/admin/ui";

export default function Page() {
  return (
    <div className="space-y-4">
      <PageHeader title="Integrations" subtitle="Manage your third-party API keys securely." />
      <Card className="p-4">
        <h2 className="text-[15px] font-semibold">Connect other platforms</h2>
        <p className="mt-1 text-[13px] text-muted">
          Connect Yangaa to email, tracking, and developer tools. Use this key to integrate with external applications and services.
        </p>
      </Card>
      <ResourceIndex
        title="All Integrations"
        resource="apps"
        searchPlaceholder="Search"
        columns={[
          { key: "title", label: "App" },
          { key: "embedded", label: "Embedded" },
        ]}
        emptyTitle="No integrations match your search."
        emptyDescription="Connect other platforms to sync buyers, tracking, and sales."
      />
    </div>
  );
}
