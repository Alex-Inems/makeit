"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Blog posts"
      resource="articles"
      createHref="/dashboard/content/blog-posts/new"
      createLabel="Create blog post"
      columns={[{"key":"title","label":"Title"},{"key":"author","label":"Author"},{"key":"published_at","label":"Published","type":"date"}]}
      
      
    />
  );
}
