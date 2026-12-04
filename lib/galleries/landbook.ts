import { extractJsonLd, fetchHtml, walkJsonLd } from "./jsonld";

export type GalleryListingItem = {
  galleryUrl: string;
  name: string;
  type: string;
  image?: string;
};

export type GallerySite = GalleryListingItem & {
  homepageUrl: string;
  genre?: string | null;
  keywords?: string[];
};

function listingUrl(page: number) {
  return page <= 1 ? "https://land-book.com/" : `https://land-book.com/?page=${page}`;
}

export async function listLandbookPage(page: number): Promise<GalleryListingItem[]> {
  const html = await fetchHtml(listingUrl(page));
  const items: GalleryListingItem[] = [];
  for (const block of extractJsonLd(html)) {
    walkJsonLd(block, (node) => {
      if (node["@type"] !== "ListItem" || !node.item || typeof node.item !== "object") return;
      const item = node.item as Record<string, unknown>;
      const type = String(item["@type"] ?? "");
      if (type === "Product") return;
      const url = typeof item.url === "string" ? item.url : "";
      const name = typeof item.name === "string" ? item.name : "";
      if (!url.includes("/websites/")) return;
      items.push({
        galleryUrl: url,
        name,
        type,
        image: typeof item.image === "string" ? item.image : undefined,
      });
    });
  }
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.galleryUrl)) return false;
    seen.add(item.galleryUrl);
    return true;
  });
}

export async function resolveLandbookSite(item: GalleryListingItem): Promise<GallerySite | null> {
  const html = await fetchHtml(item.galleryUrl);
  let homepageUrl = "";
  let genre: string | null = null;
  let keywords: string[] = [];
  for (const block of extractJsonLd(html)) {
    walkJsonLd(block, (node) => {
      if (typeof node.sameAs === "string" && node.sameAs.startsWith("http") && !node.sameAs.includes("land-book.com")) {
        homepageUrl = node.sameAs;
      }
      if (typeof node.genre === "string") genre = node.genre;
      if (typeof node.keywords === "string") {
        keywords = node.keywords.split(",").map((part) => part.trim()).filter(Boolean);
      }
    });
  }
  if (!homepageUrl) return null;
  return { ...item, homepageUrl, genre, keywords };
}
