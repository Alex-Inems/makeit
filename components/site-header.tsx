import Link from "next/link";
import { MakeitMark } from "@/components/admin/icons";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-white text-ink shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
      <div className="mx-auto flex h-16 max-w-3xl items-center px-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <MakeitMark fill="#1E40AF" />
          Yangaa
        </Link>
      </div>
    </header>
  );
}
