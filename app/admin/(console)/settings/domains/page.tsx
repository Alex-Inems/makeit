"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Domains"
      resource="domains"
      columns={[
        { key: "host", label: "Domain" },
        { key: "kind", label: "Type", type: "badge" },
        { key: "ssl_enabled", label: "SSL" },
      ]}
    />
  );
}
