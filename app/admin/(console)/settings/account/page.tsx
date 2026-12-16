"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/admin/ui";

export default function AccountDangerPage() {
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [shopConfirm, setShopConfirm] = useState("");
  const [accountConfirm, setAccountConfirm] = useState("");
  const [busy, setBusy] = useState<"shop" | "account" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/shops")
      .then((res) => res.json())
      .then((json) => {
        const current = (json.shops || []).find((shop: { id: string }) => shop.id === json.currentId) || json.shops?.[0];
        setShopName(current?.name || "");
        setEmail(json.account?.email || "");
      })
      .catch(() => undefined);
  }, []);

  async function deleteShop() {
    if (!window.confirm("Delete this store and everything in it? This cannot be undone.")) return;
    setBusy("shop");
    setError("");
    const res = await fetch("/api/shop/shops", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: shopConfirm }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(json.error || "Could not delete store");
      return;
    }
    if (json.remaining > 0) {
      window.location.href = "/admin";
      return;
    }
    window.location.href = "/admin/login";
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account and every store on it? This cannot be undone.")) return;
    setBusy("account");
    setError("");
    const res = await fetch("/api/auth/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: accountConfirm }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(json.error || "Could not delete account");
      return;
    }
    window.location.href = "/";
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <PageHeader title="Delete" subtitle="Remove this store or your whole account." />
      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <Card className="space-y-3 p-4">
        <h2 className="text-[15px] font-semibold">Delete this store</h2>
        <p className="m-0 text-[13px] text-muted">
          Removes products, orders, and settings for {shopName ? <strong>{shopName}</strong> : "this store"}. Your login
          stays unless you also delete the account.
        </p>
        <Field label={`Type DELETE or “${shopName || "shop name"}”`}>
          <input
            className={inputClass}
            value={shopConfirm}
            onChange={(event) => setShopConfirm(event.target.value)}
            autoComplete="off"
            placeholder="DELETE"
          />
        </Field>
        <Button type="button" variant="danger" disabled={busy !== null || !shopConfirm.trim()} onClick={() => void deleteShop()}>
          {busy === "shop" ? "Deleting…" : "Delete store"}
        </Button>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="text-[15px] font-semibold">Delete account</h2>
        <p className="m-0 text-[13px] text-muted">
          Deletes every store on {email || "this login"}, then closes the account.
        </p>
        <Field label={`Type DELETE or ${email || "your email"}`}>
          <input
            className={inputClass}
            value={accountConfirm}
            onChange={(event) => setAccountConfirm(event.target.value)}
            autoComplete="off"
            placeholder="DELETE"
          />
        </Field>
        <Button
          type="button"
          variant="danger"
          disabled={busy !== null || !accountConfirm.trim()}
          onClick={() => void deleteAccount()}
        >
          {busy === "account" ? "Deleting…" : "Delete account"}
        </Button>
      </Card>
    </div>
  );
}
