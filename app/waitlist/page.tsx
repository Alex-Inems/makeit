import type { Metadata } from "next";
import { WaitlistPage } from "@/components/waitlist/waitlist-page";

export const metadata: Metadata = {
  title: "Yangaa waitlist — your business deserves a website of its own",
  description:
    "Join the Yangaa waitlist for a free website for digital and physical products, with a free custom subdomain, orders, CRM, and email marketing.",
};

export default function Page() {
  return <WaitlistPage />;
}
