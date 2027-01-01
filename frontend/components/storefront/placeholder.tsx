"use client";

import { useEffect, useState } from "react";

export function ProductPlaceholder({ label = "Product image placeholder" }: { label?: string }) {
  return (
    <div className="sf-placeholder" role="img" aria-label={label}>
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="8" y="14" width="48" height="36" rx="4" stroke="currentColor" strokeWidth="2" />
        <path d="M8 42l12-12 8 8 10-14 18 18" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="22" cy="24" r="4" stroke="currentColor" strokeWidth="2" />
      </svg>
    </div>
  );
}

export function ProductImage({
  src,
  alt,
  fallback,
  lazy = true,
  priority = false,
}: {
  src?: string | null;
  alt: string;
  /** Used when `src` fails, for example a full-size photo after a missing grid image. */
  fallback?: string | null;
  lazy?: boolean;
  priority?: boolean;
}) {
  const [current, setCurrent] = useState(src);
  useEffect(() => setCurrent(src), [src]);
  if (!current) return <ProductPlaceholder label={alt || "Product image placeholder"} />;
  return (
    <img
      src={current}
      alt={alt}
      loading={priority || !lazy ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      onError={() => {
        if (fallback && current !== fallback) setCurrent(fallback);
        else setCurrent("");
      }}
    />
  );
}
