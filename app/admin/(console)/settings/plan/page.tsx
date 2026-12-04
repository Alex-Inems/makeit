"use client";
import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/admin/ui";
export default function Page() {
  const [shop, setShop] = useState<{ plan?: string } | null>(null);
  useEffect(() => { void fetch("/api/shop/settings").then(r=>r.json()).then(j=>setShop(j.shop)); }, []);
  return (
    <div>
      <PageHeader title="Plan" />
      <Card className="p-4 text-sm">
        <p className="text-lg font-semibold capitalize">{shop?.plan ?? "trial"}</p>
        <p className="mt-2 text-muted">Trial, Basic, Grow, Advanced, and Plus are stored on this store.</p>
      </Card>
    </div>
  );
}
