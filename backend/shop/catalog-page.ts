/** How many product cards the storefront draws per request. */
export const GRID_PAGE = 24;

export type GridSort = "newest" | "price-asc" | "price-desc" | "name";

export function gridSort(value: string | null | undefined): GridSort {
  if (value === "price-asc" || value === "price-desc" || value === "name" || value === "newest") return value;
  return "newest";
}

/** Strip characters that would break a PostgREST `or` filter. */
export function catalogSearch(value: string | null | undefined) {
  return (value || "")
    .replace(/[%_,.()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

/** Inclusive range that asks for one extra row so the caller can tell if another page exists. */
export function catalogPageRange(offset: number, page = GRID_PAGE) {
  const from = Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0;
  return { from, to: from + page };
}

export function pageFromRows<T>(rows: T[] | null | undefined, page = GRID_PAGE) {
  const list = rows ?? [];
  return { items: list.slice(0, page), hasMore: list.length > page };
}
