"use client";

import Link from "next/link";
import { settingsNav } from "@/lib/admin/nav";
import { Card, PageHeader } from "@/components/admin/ui";

export default function SettingsIndex() {
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Settings" subtitle="Only the bits you need to run the shop." />
      <Card>
        <ul>
          {settingsNav.map((item) => (
            <li key={item.href} className="border-b border-line last:border-b-0">
              <Link href={item.href} className="flex min-h-16 flex-col justify-center px-4 py-3 hover:bg-sidebar">
                <span className="font-medium">{item.label}</span>
                {item.hint ? <span className="text-[13px] text-muted">{item.hint}</span> : null}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="flex min-h-16 w-full items-center px-4 py-3 text-left font-medium hover:bg-sidebar"
              onClick={() => {
                void fetch("/api/auth/logout", { method: "POST" }).then(() => {
                  window.location.href = "/admin/login";
                });
              }}
            >
              Log out
            </button>
          </li>
        </ul>
      </Card>
    </div>
  );
}
