"use client";
import { Card, PageHeader } from "@/components/admin/ui";
export default function Page() {
  return (
    <div>
      <PageHeader title="Languages" />
      <Card className="p-4 text-sm">English (default). Additional locales would map to translated theme assets and markets.</Card>
    </div>
  );
}
