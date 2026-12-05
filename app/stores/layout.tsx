"use client";

import { MakeitMark } from "@/components/admin/icons";
import { readJson } from "@/lib/http/json";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

export default function StoresLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="admin-app min-h-svh bg-background">{children}</div>}>
      <StoresChrome>{children}</StoresChrome>
    </Suspense>
  );
}

function StoresChrome({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");

  useEffect(() => {
    void fetch("/api/auth/me")
      .then((res) => readJson(res, { account: null as { email?: string } | null }))
      .then((json) => setEmail(json.account?.email || ""))
      .catch(() => undefined);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="admin-app min-h-svh bg-background">
      <header className="flex h-14 items-center justify-between bg-topbar px-4 text-white">
        <Link href="/stores" className="flex items-center gap-2">
          <MakeitMark />
          <span className="text-[13px] font-medium tracking-[0.16em]">MAKEIT</span>
        </Link>
        <div className="flex items-center gap-3">
          {email ? <span className="hidden text-[12px] text-white/55 sm:inline">{email}</span> : null}
          <button type="button" onClick={() => void logout()} className="text-[12px] text-white/80 hover:text-white">
            Log out
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
