"use client";

import { useEffect, useState, type ReactNode } from "react";
import { goAdminOverview } from "@/lib/admin/after-save";
import { Button, Card, MobileSave, PageHeader } from "./ui";

type SettingsPayload = { shop?: Record<string, unknown>; settings?: Record<string, unknown> };

type SettingsCurrent = {
  shop: Record<string, unknown>;
  settings: Record<string, unknown>;
  account?: { first_name?: string | null; last_name?: string | null; email?: string } | null;
  paystack?: Record<string, unknown>;
  bachs?: Record<string, unknown>;
};

export function SettingsForm({
  title,
  subtitle,
  children,
  build,
  stayOnSave = false,
  saveLabel = "Save",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode | ((current: SettingsCurrent) => ReactNode);
  build: (form: FormData, current: SettingsCurrent) => SettingsPayload;
  stayOnSave?: boolean;
  saveLabel?: string;
}) {
  const [current, setCurrent] = useState<SettingsCurrent | null>(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/shop/settings");
    const json = await res.json();
    setCurrent({
      shop: json.shop ?? {},
      settings: json.settings ?? {},
      account: json.account ?? null,
      paystack: json.paystack,
      bachs: json.bachs,
    });
  }

  useEffect(() => {
    void load();
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current) return;
    setSaving(true);
    setError("");
    setSaved("");
    const payload = build(new FormData(event.currentTarget), current);
    const res = await fetch("/api/shop/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(String(json.error || "Could not save"));
      if (json.settings) {
        setCurrent({
          shop: json.shop ?? current.shop,
          settings: json.settings ?? current.settings,
          account: json.account ?? current.account,
          paystack: current.paystack,
          bachs: current.bachs,
        });
      }
      return;
    }
    setSaved("Saved");
    if (stayOnSave) {
      await load();
      return;
    }
    goAdminOverview();
  }

  if (!current) return <p className="text-sm text-muted">Loading settings…</p>;

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl">
      <PageHeader
        title={title}
        subtitle={subtitle}
        hideActionsOnMobile
        primary={<Button type="submit">{saving ? "Saving…" : saveLabel}</Button>}
      />
      {saved ? <p className="mb-3 text-[15px] text-accent">{saved}</p> : null}
      {error ? <p className="mb-3 text-[15px] text-danger">{error}</p> : null}
      <Card className="space-y-4 p-4">{typeof children === "function" ? children(current) : children}</Card>
      <MobileSave>
        <Button type="submit">{saving ? "Saving…" : saveLabel}</Button>
      </MobileSave>
    </form>
  );
}

export function shopValue(shop: Record<string, unknown>, key: string) {
  const value = shop[key];
  return value == null ? "" : String(value);
}
