"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MakeitMark } from "@/components/admin/icons";

const NAV = [
  {
    href: "/admin",
    label: "Overview",
    match: (path: string) => path === "/admin",
    icon: "M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z",
  },
  {
    href: "/admin/stores",
    label: "Stores",
    match: (path: string) => path.startsWith("/admin/stores"),
    icon: "M239.89,198.12l-14.26-120a16,16,0,0,0-16-14.12H176a48,48,0,0,0-96,0H46.33a16,16,0,0,0-16,14.12l-14.26,120A16,16,0,0,0,20,210.6a16.13,16.13,0,0,0,12,5.4H223.92A16.13,16.13,0,0,0,236,210.6,16,16,0,0,0,239.89,198.12ZM128,32a32,32,0,0,1,32,32H96A32,32,0,0,1,128,32ZM32,200,46.33,80H80v24a8,8,0,0,0,16,0V80h64v24a8,8,0,0,0,16,0V80h33.75l14.17,120Z",
  },
  {
    href: "/admin/orders",
    label: "Orders",
    match: (path: string) => path.startsWith("/admin/orders"),
    icon: "M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm0,144H32V64H224V192ZM56,96a8,8,0,0,1,8-8H192a8,8,0,0,1,0,16H64A8,8,0,0,1,56,96Zm0,32a8,8,0,0,1,8-8H192a8,8,0,0,1,0,16H64A8,8,0,0,1,56,128Zm0,32a8,8,0,0,1,8-8h72a8,8,0,0,1,0,16H64A8,8,0,0,1,56,160Z",
  },
  {
    href: "/admin/merchants",
    label: "Merchants",
    match: (path: string) => path.startsWith("/admin/merchants"),
    icon: "M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z",
  },
  {
    href: "/admin/mail",
    label: "Emails",
    match: (path: string) => path.startsWith("/admin/mail"),
    icon: "M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm0,16V76.4l-96,57.6L32,76.4V64ZM32,192V91.1l89.43,53.66a16,16,0,0,0,16.14,0L224,91.1V192Z",
  },
  {
    href: "/admin/waitlist",
    label: "Waitlist",
    match: (path: string) => path.startsWith("/admin/waitlist"),
    icon: "M216,48H40A16,16,0,0,0,24,64V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48Zm0,144H40V64H216V192ZM176,96a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,96Zm0,32a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,128Zm-40,32a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h40A8,8,0,0,1,136,160Z",
  },
];

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 256 256" className="h-[18px] w-[18px] shrink-0 fill-current" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function SidebarBody({
  pathname,
  onPick,
  onLogout,
}: {
  pathname: string;
  onPick?: () => void;
  onLogout: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-3 px-5 py-5">
        <MakeitMark />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff9a5c]">Yangaa</p>
          <p className="text-[16px] font-semibold text-white">CRM</p>
        </div>
      </div>
      <p className="px-6 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8b93a7]">Platform</p>
      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onPick}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium ${
                active ? "bg-[#ff751f] text-white shadow-[0_8px_20px_-12px_rgba(255,117,31,0.9)]" : "text-[#d7dbe3] hover:bg-white/8 hover:text-white"
              }`}
            >
              <Glyph d={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 rounded-xl bg-white/5 px-3 py-2.5">
          <p className="text-[11px] text-[#8b93a7]">Signed in as</p>
          <p className="text-[13px] font-medium text-white">Yangaa operator</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex h-10 w-full items-center justify-center rounded-xl border border-white/10 text-[14px] font-medium text-[#d7dbe3] hover:bg-white/8 hover:text-white"
        >
          Log out
        </button>
      </div>
    </>
  );
}

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("overflow-hidden", open);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("overflow-hidden");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="min-h-svh bg-[#f4f1ec] text-[#1d2433]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] flex-col bg-[#121722] lg:flex">
        <SidebarBody pathname={pathname} onLogout={() => void logout()} />
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/45" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-[min(280px,86vw)] flex-col bg-[#121722] shadow-2xl">
            <SidebarBody pathname={pathname} onPick={() => setOpen(false)} onLogout={() => void logout()} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[256px]">
        <header className="sticky top-0 z-20 border-b border-[#e6e0d8] bg-[#f4f1ec]/92 backdrop-blur">
          <div className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-4 lg:px-8">
            <div className="flex min-w-0 items-start gap-3 sm:items-center">
              <button
                type="button"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#e6e0d8] bg-white lg:hidden"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
              >
                <span className="flex flex-col gap-1">
                  <span className="block h-0.5 w-4 bg-[#1d2433]" />
                  <span className="block h-0.5 w-4 bg-[#1d2433]" />
                  <span className="block h-0.5 w-4 bg-[#1d2433]" />
                </span>
              </button>
              <div className="min-w-0">
                <h1 className="break-words text-[18px] font-semibold tracking-tight sm:text-[22px]">{title}</h1>
                {subtitle ? <p className="break-words text-[12px] text-[#667085] sm:text-[13px]">{subtitle}</p> : null}
              </div>
            </div>
            {actions ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">{actions}</div> : null}
          </div>
        </header>
        <main className="px-3 py-4 sm:px-4 sm:py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
