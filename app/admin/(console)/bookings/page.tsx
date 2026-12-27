"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Bookings Overview"
      description="Times shown in: UTC"
      resource="orders"
      searchPlaceholder="Search by event, product or attendee..."
      emptyText="No bookings yet"
      match={() => false}
      stats={[
        { label: "Total Bookings", value: 0 },
        { label: "Upcoming", value: 0 },
        { label: "Confirmed", value: 0 },
        { label: "Cancelled", value: 0 },
      ]}
      columns={[
        { key: "name", label: "Event Name" },
        { key: "email", label: "Provider" },
        { key: "created_at", label: "Booking Time", type: "date" },
        { key: "status", label: "Booking Type" },
        { key: "fulfillment_status", label: "Status", type: "badge" },
        { key: "email", label: "Attendees" },
        { key: "name", label: "Meeting Link" },
      ]}
    />
  );
}
