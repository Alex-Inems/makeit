import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { LEGAL_EMAIL, LEGAL_ENTITY } from "@/lib/brand";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-4 bg-background px-6 pt-24 pb-28 text-ink">
      <SiteHeader />
      <h1 className="text-3xl font-semibold">{title}</h1>
      <div className="flex flex-col gap-4 text-[15px] leading-7 text-muted">{children}</div>
      <p className="text-sm text-muted">
        Yangaa is operated by {LEGAL_ENTITY}. Questions: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>
      </p>
      <p className="flex flex-wrap gap-4 text-sm font-semibold text-[#1E40AF]">
        <Link href="/privacy">Privacy</Link>
        <Link href="/cookies">Cookies</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/">Home</Link>
      </p>
    </main>
  );
}
