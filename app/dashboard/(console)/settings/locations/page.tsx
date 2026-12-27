"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Locations"
      resource="locations"
      createHref="/dashboard/settings/locations/new"
      createLabel="Add location"
      columns={[
        { key: "name", label: "Location" },
        { key: "city", label: "City" },
        { key: "country_code", label: "Country" },
        { key: "active", label: "Active" },
      ]}
    />
  );
}
