"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { storeHref } from "./client";

export function useStoreHref() {
  const pathname = usePathname();
  const preview = useSearchParams().get("preview_template");
  return (path: string, _pathname?: string) => storeHref(path, pathname, preview);
}
