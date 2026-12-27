"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Gift cards"
      resource="gift_cards"
      createHref="/dashboard/gift-cards/new"
      createLabel="Issue gift card"
      columns={[{"key":"code_last_characters","label":"Code"},{"key":"initial_value","label":"Initial value","type":"money"},{"key":"balance","label":"Current balance","type":"money"},{"key":"status","label":"Status","type":"badge"}]}
      
      
    />
  );
}
