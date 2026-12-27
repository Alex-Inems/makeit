"use client";

import { MakeitMark } from "@/components/admin/icons";
import { readJson } from "@/lib/http/json";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

export function StoresChrome({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="admin-app stores-app min-h-svh bg-background">{children}</div>}>
      <StoresChromeInner>{children}</StoresChromeInner>
    </Suspense>
  );
}

function StoresChromeInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");

  useEffect(() => {
    void fetch("/api/auth/account")
      .then((res) => {
        if (res.status === 401) {
          window.location.replace("/dashboard/signup");
          return { account: null as { email?: string } | null };
        }
        return readJson(res, { account: null as { email?: string } | null });
      })
      .then((json) => setEmail(json.account?.email || ""))
      .catch(() => undefined);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/dashboard/signup");
    router.refresh();
  }

  return (
    <div className="admin-app stores-app min-h-svh bg-background pt-12">
      <header className="fixed inset-x-0 top-0 z-40 flex h-12 items-center justify-between border-b border-line bg-white px-4 text-ink">
        <Link href="/stores" className="flex items-center gap-2">
          <MakeitMark fill="#1E40AF" />
          <span className="text-[12px] font-medium">Yangaa</span>
        </Link>
        <div className="flex items-center gap-3">
          {email ? <span className="hidden text-[11px] text-muted sm:inline">{email}</span> : null}
          <button type="button" onClick={() => void logout()} className="text-[11px] text-ink hover:text-accent">
            Log out
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
