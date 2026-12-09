"use client";

import { MakeitMark } from "@/components/admin/icons";
import { ShareShop } from "@/components/admin/share-shop";

export function DoneStep({ storeName, website }: { storeName: string; website: string }) {
  return (
    <main className="onboard">
      <div className="onboard-card onboard-done">
        <div className="onboard-mark">
          <MakeitMark />
        </div>
        <p className="onboard-step">You did it</p>
        <h1 className="onboard-title">{storeName.trim() || "Your shop"} is open</h1>
        <p className="onboard-hint">People can visit your shop, tap WhatsApp, and buy. You can add more items any time.</p>
        <div className="onboard-share">
          <ShareShop url={website} name={storeName.trim() || "my shop"} />
        </div>
        <div className="onboard-actions">
          <a className="onboard-next" href={website}>
            See shop
          </a>
          <a className="onboard-back" href="/admin">
            Go to Home
          </a>
        </div>
      </div>
    </main>
  );
}
