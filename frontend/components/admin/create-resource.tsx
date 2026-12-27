"use client";

import { useRouter } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { Button, Card, PageHeader } from "./ui";

export function CreateResource({
  title,
  type,
  backHref,
  children,
  transform,
}: {
  title: string;
  type: string;
  backHref: string;
  children: ReactNode;
  transform?: (data: Record<string, string>) => Record<string, unknown>;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <CreateResourceInner title={title} type={type} backHref={backHref} transform={transform}>
        {children}
      </CreateResourceInner>
    </Suspense>
  );
}

function CreateResourceInner({
  title,
  type,
  backHref,
  children,
  transform,
}: {
  title: string;
  type: string;
  backHref: string;
  children: ReactNode;
  transform?: (data: Record<string, string>) => Record<string, unknown>;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const raw = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    const res = await fetch("/api/shop/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, row: transform ? transform(raw) : raw }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl">
      <PageHeader title={title} primary={<Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>} />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <Card className="space-y-3 p-4">{children}</Card>
    </form>
  );
}
