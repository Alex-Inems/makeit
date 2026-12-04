"use client";

import { Card, PageHeader } from "@/components/admin/ui";

export default function AttributionPage() {
  return (
    <div>
      <PageHeader title="Attribution" subtitle="How customers find this shop" />
      <Card className="p-8 text-sm text-muted">Direct is the only channel until pixels fire from the storefront.</Card>
    </div>
  );
}
