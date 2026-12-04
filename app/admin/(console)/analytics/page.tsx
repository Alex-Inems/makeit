"use client";

import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/admin/ui";

export default function AnalyticsPage() {
  const [data, setData] = useState<{
    stats?: { salesLabel: string; customerCount: number; openCheckouts: number };
  } | null>(null);
  useEffect(() => {
    void fetch("/api/shop/bootstrap").then((r) => r.json()).then(setData);
  }, []);
  return (
    <div>
      <PageHeader title="Analytics" subtitle="Live from orders on this shop" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-muted uppercase">Total sales</p>
          <p className="mt-2 text-2xl font-semibold">{data?.stats?.salesLabel ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted uppercase">Customers</p>
          <p className="mt-2 text-2xl font-semibold">{data?.stats?.customerCount ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted uppercase">Open checkouts</p>
          <p className="mt-2 text-2xl font-semibold">{data?.stats?.openCheckouts ?? "—"}</p>
        </Card>
      </div>
    </div>
  );
}
