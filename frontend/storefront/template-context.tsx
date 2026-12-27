"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StoreTemplateId } from "./template";

const StoreTemplateContext = createContext<StoreTemplateId>("1");

export function StoreTemplateProvider({
  initial,
  children,
}: {
  initial: StoreTemplateId;
  children: ReactNode;
}) {
  return <StoreTemplateContext.Provider value={initial}>{children}</StoreTemplateContext.Provider>;
}

export function useStoreTemplate(fallback: StoreTemplateId = "1") {
  return useContext(StoreTemplateContext) || fallback;
}
