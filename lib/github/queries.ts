export type DiscoveryQuery = {
  q: string;
  categorySlug: string;
  frameworkSlug: string | null;
  industry: string | null;
};

const BASE = "archived:false is:public";

export const DISCOVERY_QUERIES: DiscoveryQuery[] = [
  { q: `${BASE} html css website template stars:>=20`, categorySlug: "html-templates", frameworkSlug: "html-css", industry: "generic" },
  { q: `${BASE} "html template" landing stars:>=15`, categorySlug: "html-templates", frameworkSlug: "html-css", industry: "generic" },
  { q: `${BASE} react website template stars:>=30`, categorySlug: "react-templates", frameworkSlug: "react", industry: "generic" },
  { q: `${BASE} "react landing" template stars:>=20`, categorySlug: "react-templates", frameworkSlug: "react", industry: "generic" },
  { q: `${BASE} next.js template landing stars:>=40`, categorySlug: "next-templates", frameworkSlug: "nextjs", industry: "generic" },
  { q: `${BASE} nextjs starter website stars:>=30`, categorySlug: "next-templates", frameworkSlug: "nextjs", industry: "generic" },
  { q: `${BASE} tailwindcss landing template stars:>=25`, categorySlug: "html-templates", frameworkSlug: "tailwind", industry: "generic" },
  { q: `${BASE} bootstrap website template stars:>=25`, categorySlug: "html-templates", frameworkSlug: "bootstrap", industry: "generic" },
  { q: `${BASE} saas landing page next.js stars:>=20`, categorySlug: "saas-landing", frameworkSlug: "nextjs", industry: "saas" },
  { q: `${BASE} saas landing react tailwind stars:>=20`, categorySlug: "saas-landing", frameworkSlug: "react", industry: "saas" },
  { q: `${BASE} ecommerce storefront next.js stars:>=20`, categorySlug: "ecommerce", frameworkSlug: "nextjs", industry: "ecommerce" },
  { q: `${BASE} ecommerce template react stars:>=15`, categorySlug: "ecommerce", frameworkSlug: "react", industry: "ecommerce" },
  { q: `${BASE} restaurant website template stars:>=10`, categorySlug: "restaurant", frameworkSlug: "html-css", industry: "restaurant" },
  { q: `${BASE} restaurant next.js template stars:>=5`, categorySlug: "restaurant", frameworkSlug: "nextjs", industry: "restaurant" },
  { q: `${BASE} hotel website template stars:>=10`, categorySlug: "hotel", frameworkSlug: "html-css", industry: "hotel" },
  { q: `${BASE} hotel booking next.js stars:>=5`, categorySlug: "hotel", frameworkSlug: "nextjs", industry: "hotel" },
  { q: `${BASE} real estate website template stars:>=10`, categorySlug: "real-estate", frameworkSlug: "html-css", industry: "real_estate" },
  { q: `${BASE} real-estate next.js template stars:>=5`, categorySlug: "real-estate", frameworkSlug: "nextjs", industry: "real_estate" },
  { q: `${BASE} agency website template stars:>=15`, categorySlug: "agency", frameworkSlug: "html-css", industry: "agency" },
  { q: `${BASE} "digital agency" next.js template stars:>=10`, categorySlug: "agency", frameworkSlug: "nextjs", industry: "agency" },
  { q: `${BASE} portfolio website template stars:>=20`, categorySlug: "portfolio", frameworkSlug: "html-css", industry: "portfolio" },
  { q: `${BASE} portfolio next.js template stars:>=20`, categorySlug: "portfolio", frameworkSlug: "nextjs", industry: "portfolio" },
  { q: `${BASE} business website template html stars:>=15`, categorySlug: "business", frameworkSlug: "html-css", industry: "business" },
  { q: `${BASE} company website next.js template stars:>=10`, categorySlug: "business", frameworkSlug: "nextjs", industry: "business" },
];

export function filterQueries(input: {
  categorySlug?: string | null;
  frameworkSlug?: string | null;
  industry?: string | null;
}) {
  return DISCOVERY_QUERIES.filter((query) => {
    if (input.categorySlug && query.categorySlug !== input.categorySlug) return false;
    if (input.frameworkSlug && query.frameworkSlug !== input.frameworkSlug) return false;
    if (input.industry && query.industry !== input.industry) return false;
    return true;
  });
}
