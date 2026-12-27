import { requireMerchantPage } from "@/lib/auth/require-merchant-page";

export default async function SetupLayout({ children }: { children: React.ReactNode }) {
  await requireMerchantPage();
  return children;
}
