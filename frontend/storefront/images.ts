/**
 * Grid photos are stored next to the original as `{id}.grid.webp`.
 * Older uploads have no grid file. The card falls back to the original if that URL 404s.
 */
export function gridImageSrc(src: string) {
  if (!/\/products\/[0-9a-f-]{36}\.[a-z0-9]+/i.test(src)) return src;
  if (/\.grid\.webp(\?|$)/i.test(src)) return src;
  return src.replace(/(\.[a-z0-9]+)(\?[^#]*)?$/i, ".grid.webp$2");
}
