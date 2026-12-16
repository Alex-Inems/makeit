"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Card, PageHeader, inputClass } from "@/components/admin/ui";

type ShopRow = { id: string; name: string; sell_mode?: "digital" | "store" };

export default function AccountDangerPage() {
  const [shops, setShops] = useState<ShopRow[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [selectedShopId, setSelectedShopId] = useState("");
  const [shopConfirm, setShopConfirm] = useState("");
  const [accountConfirm, setAccountConfirm] = useState("");
  const [busy, setBusy] = useState<"shop" | "account" | null>(null);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState<"shop" | "account" | null>(null);

  useEffect(() => {
    void fetch("/api/shop/shops")
      .then((res) => res.json())
      .then((json) => {
        const rows = (json.shops || []) as ShopRow[];
        setShops(rows);
        setCurrentId(json.currentId ?? null);
        setEmail(json.account?.email || "");
        const current = rows.find((shop) => shop.id === json.currentId) || rows[0];
        if (current) setSelectedShopId(current.id);
      })
      .catch(() => undefined);
  }, []);

  const selectedShop = useMemo(
    () => shops.find((shop) => shop.id === selectedShopId) || shops[0] || null,
    [shops, selectedShopId],
  );

  const shopReady =
    Boolean(selectedShop) &&
    (shopConfirm.trim().toLowerCase() === "delete" || shopConfirm.trim() === selectedShop?.name);
  const accountReady =
    accountConfirm.trim().toLowerCase() === "delete" || accountConfirm.trim().toLowerCase() === email.toLowerCase();

  async function deleteShop() {
    if (!selectedShop || !shopReady) return;
    setBusy("shop");
    setError("");
    const res = await fetch("/api/shop/shops", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selectedShop.id, confirm: shopConfirm }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(json.error || "Could not delete store");
      return;
    }
    window.location.href = json.remaining > 0 ? "/admin" : "/stores";
  }

  async function deleteAccount() {
    if (!accountReady) return;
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
    window.location.href = "/admin/login";
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Delete" subtitle="Close a shop, or remove this login entirely." />

      {error ? (
        <p className="mb-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div className="space-y-3">
        <Card className="overflow-hidden p-0">
          <button
            type="button"
            className="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-[#fafafa]"
            onClick={() => setPanel((current) => (current === "shop" ? null : "shop"))}
            aria-expanded={panel === "shop"}
          >
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#fef2f2] text-[15px] font-bold text-danger">
              1
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Delete a store</span>
              <span className="mt-0.5 block text-[13px] text-muted">
                Products and orders for that shop go away. Your login stays.
              </span>
            </span>
            <span className="mt-1 text-[12px] font-semibold text-muted">{panel === "shop" ? "Hide" : "Open"}</span>
          </button>

          {panel === "shop" ? (
            <div className="space-y-3 border-t border-line px-4 py-4">
              {shops.length > 1 ? (
                <label className="block text-[13px] font-medium">
                  Which store?
                  <select
                    className={`${inputClass} mt-1.5`}
                    value={selectedShop?.id || ""}
                    onChange={(event) => {
                      setSelectedShopId(event.target.value);
                      setShopConfirm("");
                    }}
                  >
                    {shops.map((shop) => (
                      <option key={shop.id} value={shop.id}>
                        {shop.name}
                        {shop.sell_mode === "digital" ? " · Digital" : " · Physical"}
                        {shop.id === currentId ? " · Current" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="m-0 rounded-xl bg-[#f7f7f7] px-3 py-2 text-[13px]">
                  <span className="font-semibold">{selectedShop?.name || "This store"}</span>
                  <span className="text-muted">
                    {" "}
                    · {selectedShop?.sell_mode === "digital" ? "Digital" : "Physical"}
                  </span>
                </p>
              )}

              <label className="block text-[13px] font-medium">
                Type <span className="font-semibold">DELETE</span> or the shop name
                <input
                  className={`${inputClass} mt-1.5`}
                  value={shopConfirm}
                  onChange={(event) => setShopConfirm(event.target.value)}
                  autoComplete="off"
                  placeholder={selectedShop?.name || "DELETE"}
                />
              </label>

              <Button
                type="button"
                variant="danger"
                disabled={busy !== null || !shopReady}
                onClick={() => void deleteShop()}
              >
                {busy === "shop" ? "Deleting store…" : "Delete this store"}
              </Button>
            </div>
          ) : null}
        </Card>

        <Card className="overflow-hidden p-0">
          <button
            type="button"
            className="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-[#fafafa]"
            onClick={() => setPanel((current) => (current === "account" ? null : "account"))}
            aria-expanded={panel === "account"}
          >
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#fef2f2] text-[15px] font-bold text-danger">
              2
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Delete account</span>
              <span className="mt-0.5 block text-[13px] text-muted">
                Removes every store on {email || "this login"}, then signs you out.
              </span>
            </span>
            <span className="mt-1 text-[12px] font-semibold text-muted">{panel === "account" ? "Hide" : "Open"}</span>
          </button>

          {panel === "account" ? (
            <div className="space-y-3 border-t border-line px-4 py-4">
              <p className="m-0 rounded-xl border border-[#fecaca] bg-[#fff7f7] px-3 py-2 text-[13px] text-[#7f1d1d]">
                This permanently closes <strong>{email || "your account"}</strong>. You will need to sign up again to
                sell.
              </p>
              <label className="block text-[13px] font-medium">
                Type <span className="font-semibold">DELETE</span> or your email
                <input
                  className={`${inputClass} mt-1.5`}
                  value={accountConfirm}
                  onChange={(event) => setAccountConfirm(event.target.value)}
                  autoComplete="off"
                  placeholder={email || "DELETE"}
                />
              </label>
              <Button
                type="button"
                variant="danger"
                disabled={busy !== null || !accountReady}
                onClick={() => void deleteAccount()}
              >
                {busy === "account" ? "Deleting account…" : "Delete account & sign out"}
              </Button>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
