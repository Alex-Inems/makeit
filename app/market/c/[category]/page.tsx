import type { Metadata } from "next";
import { connection } from "next/server";
import { headers } from "next/headers";
import { YangaMarket } from "@/components/market/yanga-market";
import { loadMarket } from "@/lib/shop/market";
import { incomingHost } from "@/lib/shop/url";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const label = category.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  return { title: `${label} — Yanga Market` };
}

export default async function MarketCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  await connection();
  const { category } = await params;
  const catalog = await loadMarket(incomingHost(await headers()));
  return <YangaMarket catalog={catalog} category={category} />;
}
