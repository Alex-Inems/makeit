"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Menus"
      resource="menus"
      
      
      columns={[{"key":"title","label":"Menu"},{"key":"handle","label":"Handle"},{"key":"menu_items","label":"Items","type":"count"}]}
      
      
    />
  );
}
