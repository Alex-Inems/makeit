"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Legal Pages"
      description="Create legal pages like terms, privacy policy, shipping and refunds policy pages on your Yangaa store"
      resource="policies"
      createHref="/dashboard/online-store/pages/new"
      createLabel="Create Legal Page"
      searchPlaceholder="Search by name"
      emptyText="No legal pages yet. Create your first one."
      columns={[
        { key: "title", label: "Title" },
        { key: "handle", label: "Handle" },
      ]}
    />
  );
}
