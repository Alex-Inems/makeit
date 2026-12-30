import type { Metadata } from "next";
import { WaitlistPage } from "@/components/waitlist/waitlist-page";

export const metadata: Metadata = {
  title: "Yangaa waitlist — your business deserves a store of its own",
  description: "Join the Yangaa waitlist for a free online storefront, order management, and built-in CRM.",
};

export default function Page() {
  return <WaitlistPage />;
}
