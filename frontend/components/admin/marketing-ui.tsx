"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export function MarketingHeader({
  eyebrow = "Marketing",
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mkt-head">
      <div className="min-w-0">
        <p className="mkt-eyebrow">{eyebrow}</p>
        <h1 className="mkt-title">{title}</h1>
        <p className="mkt-sub">{subtitle}</p>
      </div>
      {action ? <div className="mkt-head-action">{action}</div> : null}
    </div>
  );
}

export function MarketingStats({ items }: { items: Array<{ label: string; value: string }> }) {
  return (
    <div className="mkt-stats">
      {items.map((item) => (
        <div key={item.label} className="mkt-stat">
          <p className="mkt-stat-label">{item.label}</p>
          <p className="mkt-stat-value">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

export function MarketingEmpty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mkt-empty">
      <div className="mkt-empty-mark" aria-hidden>
        ✦
      </div>
      <p className="mkt-empty-title">{title}</p>
      <p className="mkt-empty-copy">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function MarketingCta({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mkt-cta">
      {children}
    </Link>
  );
}

export function MarketingBack({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mkt-back">
      {children}
    </Link>
  );
}
