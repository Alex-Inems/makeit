import type { StoreTemplateId } from "./model";

export type { StoreTemplateId };

export function parseStoreTemplate(value?: string | null): StoreTemplateId {
  return value === "2" ? "2" : "1";
}
