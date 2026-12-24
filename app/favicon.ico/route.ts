import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { storefrontReady } from "@/lib/shop/storefront";

export async function GET(request: Request) {
  const shop = await storefrontReady();
  const brand = shop ? await getStorefrontBrand(shop) : null;
  const logo = brand?.logo_url?.trim() || "";
  if (logo) {
    const target = logo.startsWith("http") ? logo : new URL(logo, request.url).toString();
    return NextResponse.redirect(target);
  }
  const png = await readFile(path.join(process.cwd(), "public", "yangaa-logo.png"));
  return new NextResponse(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
