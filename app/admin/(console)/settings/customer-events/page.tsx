"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Customer events"
      resource="pixels"
      columns={[
        { key: "name", label: "Pixel" },
        { key: "runtime_context", label: "Runtime" },
      ]}
    />
  );
}
