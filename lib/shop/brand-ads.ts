export type BrandAd = {
  id: string;
  name: string;
  slug: string;
  href: string;
  image: string;
  tagline: string;
  city: string | null;
  kind: "brand";
  cta: string;
};

const BRAND_ADS: BrandAd[] = [
  {
    id: "brand-pepsi",
    name: "Pepsi",
    slug: "pepsi",
    href: "https://www.pepsi.com",
    image: "/store/ads/brands/pepsi.jpg",
    tagline: "Ice cold. That's the taste.",
    city: null,
    kind: "brand",
    cta: "Learn more",
  },
  {
    id: "brand-heineken",
    name: "Heineken",
    slug: "heineken",
    href: "https://www.heineken.com",
    image: "/store/ads/brands/heineken-marble.jpg",
    tagline: "Premium lager, served ice cold.",
    city: null,
    kind: "brand",
    cta: "Learn more",
  },
  {
    id: "brand-cocacola",
    name: "Coca-Cola",
    slug: "coca-cola",
    href: "https://www.coca-cola.com",
    image: "/store/ads/brands/coke-ice.jpg",
    tagline: "Real magic, ice cold.",
    city: null,
    kind: "brand",
    cta: "Learn more",
  },
  {
    id: "brand-indomie",
    name: "Indomie",
    slug: "indomie",
    href: "https://indomie.ng",
    image: "/store/ads/brands/indomie.jpg",
    tagline: "Nigeria's favourite instant noodles.",
    city: null,
    kind: "brand",
    cta: "Learn more",
  },
  {
    id: "brand-guinness",
    name: "Guinness",
    slug: "guinness",
    href: "https://www.guinness.com",
    image: "/store/ads/brands/guinness.jpg",
    tagline: "Made of more. The stout Nigeria knows.",
    city: null,
    kind: "brand",
    cta: "Learn more",
  },
  {
    id: "brand-mtn",
    name: "MTN",
    slug: "mtn",
    href: "https://www.mtn.ng",
    image: "/store/ads/brands/mtn.jpg",
    tagline: "Everywhere you go.",
    city: null,
    kind: "brand",
    cta: "Learn more",
  },
];

export function listBrandAds(): BrandAd[] {
  return BRAND_ADS.slice();
}
