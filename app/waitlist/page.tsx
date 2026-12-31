import type { Metadata } from "next";
import { connection } from "next/server";
import { WaitlistPage } from "@/components/waitlist/waitlist-page";
import { WAITLIST_COUNT_BASE } from "@/lib/platform/waitlist-launch";
import { waitlistPublicCount } from "@/lib/platform/waitlist";

export const instant = false;

export const metadata: Metadata = {
  title: "Yangaa waitlist — your business deserves a website of its own",
  description:
    "Join the Yangaa waitlist for a free website for digital and physical products, with a free custom subdomain, orders, CRM, and email marketing.",
};

export default async function Page() {
  await connection();
  let count = WAITLIST_COUNT_BASE;
  try {
    count = await waitlistPublicCount();
  } catch {
    count = WAITLIST_COUNT_BASE;
  }
  return <WaitlistPage initialCount={count} />;
}
