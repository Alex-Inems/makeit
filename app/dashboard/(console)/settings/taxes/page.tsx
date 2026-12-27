"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Taxes and duties"
      resource="tax_rates"
      columns={[
        { key: "name", label: "Tax" },
        { key: "country_code", label: "Country" },
        { key: "rate", label: "Rate" },
      ]}
    />
  );
}
