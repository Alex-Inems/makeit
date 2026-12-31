"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { storeHref } from "./client";

export function useStoreHref() {
  const pathname = usePathname();
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    setPreview(new URLSearchParams(window.location.search).get("preview_template"));
  }, [pathname]);
  return (path: string, _pathname?: string) => storeHref(path, pathname, preview);
}
