"use client";

import { useEffect, useState, type ReactNode } from "react";
import { goAdminOverview } from "@/lib/admin/after-save";
import { Button, Card, MobileSave, PageHeader } from "./ui";

type SettingsPayload = { shop?: Record<string, unknown>; settings?: Record<string, unknown> };

type SettingsCurrent = {
  shop: Record<string, unknown>;
  settings: Record<string, unknown>;
  paystack?: Record<string, unknown>;
};

export function SettingsForm({
  title,
  subtitle,
  children,
  build,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode | ((current: SettingsCurrent) => ReactNode);
  build: (form: FormData, current: SettingsCurrent) => SettingsPayload;
}) {
  const [current, setCurrent] = useState<SettingsCurrent | null>(null);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) =>
        setCurrent({
          shop: json.shop ?? {},
          settings: json.settings ?? {},
          paystack: json.paystack,
        }),
      );
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current) return;
    const payload = build(new FormData(event.currentTarget), current);
    const res = await fetch("/api/shop/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setSaved("Saved");
      goAdminOverview();
    }
  }

  if (!current) return <p className="text-sm text-muted">Loading settings…</p>;

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl">
      <PageHeader title={title} subtitle={subtitle} hideActionsOnMobile primary={<Button type="submit">Save</Button>} />
      {saved ? <p className="mb-3 text-[15px] text-accent">{saved}</p> : null}
      <Card className="space-y-4 p-4">{typeof children === "function" ? children(current) : children}</Card>
      <MobileSave>
        <Button type="submit">Save</Button>
      </MobileSave>
    </form>
  );
}

export function shopValue(shop: Record<string, unknown>, key: string) {
  const value = shop[key];
  return value == null ? "" : String(value);
}
