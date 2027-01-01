import type { Metadata } from "next";
import { connection } from "next/server";
import { headers } from "next/headers";
import { YangaMarket } from "@/components/market/yanga-market";
import { loadMarket } from "@/lib/shop/market";
import { incomingHost } from "@/lib/shop/url";

export const instant = false;

export const metadata: Metadata = {
  title: "Yanga Market — every store on Yangaa",
  description: "Browse products from every Yangaa store by category, then open the store to pay.",
};

export default async function MarketPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection();
  const query = (await searchParams).q || "";
  const catalog = await loadMarket(incomingHost(await headers()));
  return <YangaMarket catalog={catalog} query={query} />;
}
