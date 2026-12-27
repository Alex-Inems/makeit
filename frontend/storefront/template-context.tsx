"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { readStoreTemplateCookie, writeStoreTemplateCookie, type StoreTemplateId } from "./template";

const StoreTemplateContext = createContext<StoreTemplateId>("1");

export function StoreTemplateProvider({
  initial,
  children,
}: {
  initial: StoreTemplateId;
  children: ReactNode;
}) {
  const [template, setTemplate] = useState<StoreTemplateId>(initial);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("template");
    if (query === "1" || query === "2") {
      writeStoreTemplateCookie(query);
      setTemplate(query);
      return;
    }
    setTemplate(readStoreTemplateCookie() || initial);
  }, [initial]);

  return <StoreTemplateContext.Provider value={template}>{children}</StoreTemplateContext.Provider>;
}

export function useStoreTemplate(fallback: StoreTemplateId = "1") {
  return useContext(StoreTemplateContext) || fallback;
}
