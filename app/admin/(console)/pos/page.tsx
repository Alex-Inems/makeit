"use client";

import { ResourceIndex } from "@/components/admin/resource-index";
import { Card, PageHeader } from "@/components/admin/ui";

export default function PosPage() {
  return (
    <div>
      <PageHeader title="In person" subtitle="Locations that can take in-person payments" />
      <Card className="mb-4 p-4 text-sm text-muted">
        In-person sales use the same catalog, customers, taxes, and inventory as the website. Assign a location as a retail source.
      </Card>
      <ResourceIndex
        title="POS locations"
        resource="locations"
        columns={[
          { key: "name", label: "Location" },
          { key: "city", label: "City" },
          { key: "active", label: "Active" },
        ]}
      />
    </div>
  );
}
