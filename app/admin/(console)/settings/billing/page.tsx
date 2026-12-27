"use client";
import { Card, PageHeader } from "@/components/admin/ui";
export default function Page() {
  return (
    <div>
      <PageHeader title="Plans & billing" subtitle="Your current plan and any outstanding bills." />
      <Card className="p-4 text-sm text-muted">No outstanding Yangaa bill. App charges would list here next to the store plan.</Card>
    </div>
  );
}
