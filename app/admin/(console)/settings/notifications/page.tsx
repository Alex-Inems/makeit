"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Notifications"
      resource="notifications"
      columns={[
        { key: "name", label: "Notification" },
        { key: "title", label: "Subject" },
        { key: "enabled", label: "Enabled" },
      ]}
    />
  );
}
