"use client";

import { Card, PageHeader } from "@/components/admin/ui";

export default function LiveViewPage() {
  return (
    <div>
      <PageHeader title="Live view" subtitle="Sessions on the online store right now" />
      <Card className="p-8 text-sm text-muted">No live sessions. Open the storefront in another tab to generate traffic.</Card>
    </div>
  );
}
