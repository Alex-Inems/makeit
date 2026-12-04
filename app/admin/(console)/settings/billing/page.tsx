"use client";
import { Card, PageHeader } from "@/components/admin/ui";
export default function Page() {
  return (
    <div>
      <PageHeader title="Billing" />
      <Card className="p-4 text-sm text-muted">No outstanding MAKEIT bill. App charges would list here next to the store plan.</Card>
    </div>
  );
}
