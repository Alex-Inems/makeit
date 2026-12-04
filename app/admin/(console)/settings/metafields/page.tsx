"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Custom data"
      resource="metafields"
      columns={[
        { key: "namespace", label: "Namespace" },
        { key: "key", label: "Key" },
        { key: "type", label: "Type" },
        { key: "owner_resource", label: "Owner" },
      ]}
    />
  );
}
