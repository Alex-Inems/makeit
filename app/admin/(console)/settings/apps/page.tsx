"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Apps and sales channels"
      resource="apps"
      columns={[
        { key: "title", label: "App" },
        { key: "embedded", label: "Embedded" },
      ]}
    />
  );
}
