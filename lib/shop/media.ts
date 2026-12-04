export const productImages: Record<string, string> = {
  "ankara-day-dress": "/store/ankara-day-dress.jpg",
  "shea-butter-250ml": "/store/shea-butter-250ml.jpg",
  "canvas-tote": "/store/canvas-tote.jpg",
};

export const demoProducts = [
  {
    handle: "ankara-day-dress",
    title: "Ankara day dress",
    vendor: "MAKEIT Studio",
    body_html: "<p>Ready-to-wear dress cut for Lagos heat.</p>",
    product_variants: [{ id: "demo-ankara", price: 1850000, compare_at_price: 2200000, title: "Default Title" }],
  },
  {
    handle: "shea-butter-250ml",
    title: "Shea butter 250ml",
    vendor: "MAKEIT Goods",
    body_html: "<p>Unrefined shea from Northern Nigeria.</p>",
    product_variants: [{ id: "demo-shea", price: 450000, compare_at_price: null, title: "Default Title" }],
  },
  {
    handle: "canvas-tote",
    title: "Canvas tote",
    vendor: "MAKEIT Studio",
    body_html: "<p>Heavy canvas tote for market runs.</p>",
    product_variants: [{ id: "demo-tote", price: 650000, compare_at_price: null, title: "Default Title" }],
  },
];

export function imageFor(handle: string) {
  return productImages[handle] ?? "/store/ankara-day-dress.jpg";
}
