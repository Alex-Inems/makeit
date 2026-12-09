"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Shop link"
      subtitle="The address people type to open your shop."
      resource="domains"
      columns={[
        { key: "host", label: "Link" },
        { key: "kind", label: "Type", type: "badge" },
      ]}
      emptyTitle="Your shop link is ready"
      emptyDescription="Share it from Home. A custom name can be added later."
      tabs={[]}
    />
  );
}
