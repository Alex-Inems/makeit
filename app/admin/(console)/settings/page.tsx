"use client";

import Link from "next/link";
import { settingsNav } from "@/lib/admin/nav";
import { Card, PageHeader } from "@/components/admin/ui";

export default function SettingsIndex() {
  return (
    <div>
      <PageHeader title="Settings" subtitle="Store, payments, shipping, and account for this business" />
      <Card>
        <ul className="divide-y divide-line">
          {settingsNav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="block px-4 py-3 text-sm hover:bg-sidebar">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
