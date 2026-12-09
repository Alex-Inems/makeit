import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  primary,
  secondary,
  hideActionsOnMobile = false,
}: {
  title: string;
  subtitle?: string;
  primary?: ReactNode;
  secondary?: ReactNode;
  hideActionsOnMobile?: boolean;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold tracking-tight break-words text-ink md:text-[20px]">{title}</h1>
        {subtitle ? <p className="mt-1 text-[15px] leading-snug text-muted md:text-[13px]">{subtitle}</p> : null}
      </div>
      {primary || secondary ? (
        <div
          className={`w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap ${hideActionsOnMobile ? "hidden md:flex" : "flex"}`}
        >
          {secondary}
          {primary}
        </div>
      ) : null}
    </div>
  );
}

export function MobileSave({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] z-10 -mx-3 mt-4 border-t border-line bg-background/95 px-3 py-3 backdrop-blur md:hidden">
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`p-card ${className}`}>{children}</section>;
}

export function Button({
  href,
  children,
  variant = "primary",
  type = "button",
  onClick,
  disabled,
}: {
  href?: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "plain" | "danger";
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const cls = {
    primary: "p-btn p-btn-primary",
    secondary: "p-btn p-btn-secondary",
    plain: "text-[13px] font-medium text-accent hover:underline",
    danger: "p-btn p-btn-danger",
  }[variant];
  if (href) {
    return (
      <Link href={href} className={`${cls} w-full sm:w-auto`}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${cls} w-full disabled:opacity-50 sm:w-auto`}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "critical" | "info" }) {
  const cls = {
    neutral: "bg-[#e3e3e3] text-[#303030]",
    success: "bg-[#f3e6d2] text-[#6a4f2a]",
    warning: "bg-[#ffef9d] text-[#4f4700]",
    critical: "bg-[#fedad9] text-[#8e0b21]",
    info: "bg-[#efe8de] text-[#6a4f2a]",
  }[tone];
  return <span className={`p-badge ${cls}`}>{children}</span>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-[15px] md:text-[13px]">
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
    </label>
  );
}

export const inputClass = "p-input";
export const areaClass =
  "min-h-28 w-full rounded-lg border border-[#8a8a8a] bg-white px-3 py-2 text-[16px] outline-none focus:outline-2 focus:outline-accent md:text-[13px]";

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="px-6 py-16 text-center">
      <svg viewBox="0 0 60 48" className="mx-auto mb-4 h-12 w-14 text-[#8a8a8a]" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="8" y="14" width="44" height="28" rx="3" />
        <path d="M8 22h44M20 14v-4h20v4" />
      </svg>
      <p className="text-[14px] font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[13px] text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function statusTone(value: string): "neutral" | "success" | "warning" | "critical" | "info" {
  const v = value.toLowerCase();
  if (["active", "paid", "fulfilled", "enabled", "success", "published", "main"].includes(v)) return "success";
  if (["pending", "unfulfilled", "draft", "partial", "open"].includes(v)) return "warning";
  if (["cancelled", "voided", "archived", "expired", "disabled"].includes(v)) return "critical";
  if (["authorized", "scheduled"].includes(v)) return "info";
  return "neutral";
}
