import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Template } from "@/lib/types/database";
import { slugify } from "./slug";
import type { GallerySite } from "@/lib/galleries/landbook";

function hostSlug(url: string) {
  try {
    return slugify(new URL(url).hostname.replace(/^www\./, ""));
  } catch {
    return "site";
  }
}

function galleryId(galleryUrl: string) {
  const match = galleryUrl.match(/\/websites\/(\d+)/);
  return match?.[1] ?? slugify(galleryUrl);
}

const GENRE_INDUSTRY: Record<string, string> = {
  Landing: "saas",
  Portfolio: "portfolio",
  Ecommerce: "ecommerce",
  Blog: "business",
  Other: "business",
};

export async function upsertGallerySite(
  site: GallerySite,
  context: { sourceId: string; categoryId?: string | null },
) {
  const db = supabaseAdmin();
  const externalId = `land-book:${galleryId(site.galleryUrl)}`;
  const industry = site.genre ? GENRE_INDUSTRY[site.genre] ?? "generic" : "generic";
  const slug = `${hostSlug(site.homepageUrl)}-${galleryId(site.galleryUrl)}`;
  const payload = {
    source_id: context.sourceId,
    external_id: externalId,
    slug,
    name: site.name || hostSlug(site.homepageUrl),
    description: site.genre ? `${site.genre} website listed on Landbook` : "Website listed on a design gallery",
    repo_url: site.galleryUrl,
    homepage_url: site.homepageUrl,
    tags: site.keywords ?? [],
    industry,
    category_id: context.categoryId ?? null,
    attribution: `${site.name} — live site ${site.homepageUrl} — listed at ${site.galleryUrl}`,
    metadata: {
      gallery: "land-book",
      gallery_url: site.galleryUrl,
      genre: site.genre ?? null,
      keywords: site.keywords ?? [],
    },
  };

  const byExternal = await db
    .from("templates")
    .select("id, status")
    .eq("source_id", context.sourceId)
    .eq("external_id", externalId)
    .maybeSingle();

  if (byExternal.data) {
    const { data, error } = await db.from("templates").update(payload).eq("id", byExternal.data.id).select("*").single();
    if (error) throw error;
    return { template: data as Template, inserted: false };
  }

  const byHomepage = await db.from("templates").select("id").eq("homepage_url", site.homepageUrl).maybeSingle();
  if (byHomepage.data) {
    return { template: { id: byHomepage.data.id } as Template, inserted: false, duplicate: true };
  }

  const { data, error } = await db
    .from("templates")
    .insert({ ...payload, status: "discovered" })
    .select("*")
    .single();
  if (error) throw error;
  return { template: data as Template, inserted: true };
}
