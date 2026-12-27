"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Pages"
      description="Landing and sales pages served on your Yangaa subdomain or custom domain."
      resource="pages"
      createHref="/dashboard/online-store/pages/new"
      createLabel="Create Page"
      searchPlaceholder="Search by name or URL"
      emptyText="No pages yet. Create your first page from a template."
      columns={[
        { key: "title", label: "Page Name" },
        { key: "handle", label: "URL" },
        { key: "published_at", label: "Last Updated", type: "date" },
      ]}
    />
  );
}
