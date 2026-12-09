import Link from "next/link";
import { ProductCard } from "@/components/storefront/chrome";
import { NewsletterForm } from "@/components/storefront/newsletter-form";
import type { ThemeSection, ThemeTestimonial } from "@/lib/themes/presets";
import { getThemePreset, type ThemePresetId } from "@/lib/themes/presets";
import { listableProducts } from "@/lib/storefront/model";

export type HomeProduct = {
  handle: string;
  title: string;
  product_variants?: Array<{ price: number; compare_at_price: number | null }>;
  product_media?: Array<{ src?: string | null; alt?: string | null }>;
};

export type HomeCollection = {
  handle: string;
  title: string;
  body_html?: string | null;
  image_src?: string | null;
};

export type HomeArticle = {
  handle: string;
  title: string;
  summary_html?: string | null;
};

export function HomepageSections({
  sections,
  shopName,
  presetId,
  products,
  collections,
  articles,
  testimonials,
}: {
  sections: ThemeSection[];
  shopName: string;
  presetId: ThemePresetId;
  products: HomeProduct[];
  collections: HomeCollection[];
  articles: HomeArticle[];
  testimonials: ThemeTestimonial[];
}) {
  const preset = getThemePreset(presetId);
  return (
    <main>
      {sections
        .filter((section) => section.enabled)
        .map((section) => (
          <HomepageSection
            key={section.id}
            section={section}
            shopName={shopName}
            presetId={preset.id}
            hero={preset.hero}
            products={products}
            collections={collections}
            articles={articles}
            testimonials={testimonials}
          />
        ))}
    </main>
  );
}

function HomepageSection({
  section,
  shopName,
  presetId,
  hero,
  products,
  collections,
  articles,
  testimonials,
}: {
  section: ThemeSection;
  shopName: string;
  presetId: ThemePresetId;
  hero: "center" | "fullbleed" | "split";
  products: HomeProduct[];
  collections: HomeCollection[];
  articles: HomeArticle[];
  testimonials: ThemeTestimonial[];
}) {
  if (section.type === "hero") {
    return <Hero section={section} shopName={shopName} variant={hero} />;
  }
  if (section.type === "rich_text") {
    return (
      <section className="mx-auto max-w-[720px] px-5 py-16 text-center">
        <h2 className="text-3xl tracking-tight">{section.heading || "Our story"}</h2>
        <p className="mt-4 text-[16px] leading-7 text-[color:var(--store-muted)]">{section.body}</p>
      </section>
    );
  }
  if (section.type === "image_with_text") {
    return (
      <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 py-16 md:grid-cols-2">
        <div className="min-h-[280px] overflow-hidden bg-[color:var(--store-surface)]">
          {section.image ? <img src={section.image} alt="" className="h-full w-full min-h-[280px] object-cover" /> : null}
        </div>
        <div>
          <h2 className="text-3xl tracking-tight">{section.heading || "About"}</h2>
          <p className="mt-4 text-[16px] leading-7 text-[color:var(--store-muted)]">{section.body}</p>
          <Link href="/pages/about" className="mt-6 inline-block text-[14px] underline">
            Read more
          </Link>
        </div>
      </section>
    );
  }
  if (section.type === "collection_list") {
    const list = collections.filter((item) => item.handle !== "all").slice(0, 3);
    if (!list.length) return null;
    return (
      <section className="mx-auto max-w-[1200px] px-5 py-16">
        <h2 className="mb-8 text-2xl tracking-tight">{section.heading || "Collections"}</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {list.map((collection) => (
            <Link key={collection.handle} href={`/collections/${collection.handle}`} className="group block">
              <div className="aspect-[4/5] overflow-hidden bg-[color:var(--store-surface)]">
                {collection.image_src ? (
                  <img src={collection.image_src} alt={collection.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                ) : null}
              </div>
              <p className="mt-3 text-[16px]">{collection.title}</p>
              {collection.body_html ? (
                <p className="mt-1 text-[14px] text-[color:var(--store-muted)]">{stripHtml(collection.body_html)}</p>
              ) : null}
            </Link>
          ))}
        </div>
      </section>
    );
  }
  if (section.type === "testimonials") {
    if (!testimonials.length) return null;
    return (
      <section className="border-y border-[color:var(--store-surface)] bg-[color:var(--store-surface)] px-5 py-16">
        <h2 className="mb-10 text-center text-2xl tracking-tight">{section.heading || "From customers"}</h2>
        <div className="mx-auto grid max-w-[1200px] gap-8 md:grid-cols-3">
          {testimonials.map((item) => (
            <blockquote key={`${item.name}-${item.quote.slice(0, 12)}`} className="text-center">
              <p className="text-[18px] leading-7 tracking-tight">“{item.quote}”</p>
              <footer className="mt-4 text-[13px] tracking-wide text-[color:var(--store-muted)]">
                {item.name}
                {item.city ? ` · ${item.city}` : ""}
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    );
  }
  if (section.type === "journal") {
    if (!articles.length) return null;
    return (
      <section className="mx-auto max-w-[1200px] px-5 py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-2xl tracking-tight">{section.heading || "Journal"}</h2>
          <Link href="/blogs/news" className="text-[14px] underline">
            All notes
          </Link>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          {articles.map((article) => (
            <Link key={article.handle} href={`/blogs/news/${article.handle}`} className="block border-t border-[color:var(--store-surface)] pt-6">
              <h3 className="text-2xl tracking-tight">{article.title}</h3>
              {article.summary_html ? (
                <p className="mt-2 text-[15px] leading-7 text-[color:var(--store-muted)]">{stripHtml(article.summary_html)}</p>
              ) : null}
            </Link>
          ))}
        </div>
      </section>
    );
  }
  if (section.type === "newsletter") {
    return (
      <section className="mx-auto max-w-[640px] px-5 py-16 text-center">
        <h2 className="text-3xl tracking-tight">{section.heading || "Stay close"}</h2>
        <p className="mt-3 text-[16px] leading-7 text-[color:var(--store-muted)]">{section.body}</p>
        <NewsletterForm />
      </section>
    );
  }
  const visible = listableProducts(products);
  const list = section.type === "featured_collection" ? visible.slice(0, 4) : visible;
  return (
    <section className="mx-auto max-w-[1200px] px-5 py-16">
      <h2 className="mb-8 text-2xl tracking-tight">{section.heading || (section.type === "featured_collection" ? "Featured" : "Products")}</h2>
      {list.length === 0 ? (
        <p className="text-[14px] text-[color:var(--store-muted)]">This store has no products yet. Add them from admin → Products.</p>
      ) : (
        <div className={`store-product-grid store-product-grid-${presetId}`}>
          {list.map((product) => (
            <ProductCard key={product.handle} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

function Hero({
  section,
  shopName,
  variant,
}: {
  section: ThemeSection;
  shopName: string;
  variant: "center" | "fullbleed" | "split";
}) {
  const heading = section.heading?.trim() || shopName;
  const body = section.body?.trim();
  const label = section.button_label || "Catalog";
  const href = section.button_link || "/collections/all";
  const photo = section.image;
  if (variant === "split") {
    return (
      <section className="store-hero mx-auto grid max-w-[1200px] items-center gap-10 px-5 py-16 md:grid-cols-2">
        <div>
          {body ? <p className="text-[13px] tracking-[0.18em] uppercase text-[color:var(--store-muted)]">{body}</p> : null}
          <h1 className="mt-3 text-4xl tracking-tight md:text-6xl">{heading}</h1>
          <Link href={href} className="store-btn mt-8">
            {label}
          </Link>
        </div>
        <div className="min-h-[280px] overflow-hidden bg-[color:var(--store-surface)]">
          {photo ? <img src={photo} alt="" className="h-full w-full min-h-[280px] object-cover" /> : null}
        </div>
      </section>
    );
  }
  if (photo) {
    return (
      <section className="store-hero-photo relative isolate min-h-[70vh] overflow-hidden px-5 py-28 text-center text-white">
        <img src={photo} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-black/40" />
        {body ? <p className="text-[13px] tracking-[0.22em] uppercase">{body}</p> : null}
        <h1 className="mt-4 text-5xl tracking-tight md:text-7xl">{heading}</h1>
        <Link href={href} className="store-btn mt-10 bg-white text-black">
          {label}
        </Link>
      </section>
    );
  }
  if (variant === "fullbleed") {
    return (
      <section className="store-hero store-hero-bleed px-5 py-28 text-center">
        {body ? <p className="text-[13px] tracking-[0.22em] uppercase text-[color:var(--store-muted)]">{body}</p> : null}
        <h1 className="mt-4 text-5xl tracking-tight md:text-7xl">{heading}</h1>
        <Link href={href} className="store-btn mt-10">
          {label}
        </Link>
      </section>
    );
  }
  return (
    <section className="store-hero border-b border-[color:var(--store-surface)] px-5 py-20 text-center">
      {body ? <p className="text-[13px] tracking-[0.2em] uppercase text-[color:var(--store-muted)]">{body}</p> : null}
      <h1 className="mt-3 text-4xl tracking-tight">{heading}</h1>
      <Link href={href} className="store-btn mt-8">
        {label}
      </Link>
    </section>
  );
}

function stripHtml(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
