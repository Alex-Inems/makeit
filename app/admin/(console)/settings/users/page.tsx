"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Users and permissions"
      resource="shop_staff"
      columns={[
        { key: "email", label: "Email" },
        { key: "first_name", label: "First name" },
        { key: "last_name", label: "Last name" },
        { key: "role", label: "Role", type: "badge" },
      ]}
    />
  );
}
