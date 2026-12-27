import { StoresChrome } from "@/components/admin/stores-chrome";
import { requireMerchantPage } from "@/lib/auth/require-merchant-page";

export default async function StoresLayout({ children }: { children: React.ReactNode }) {
  await requireMerchantPage();
  return <StoresChrome>{children}</StoresChrome>;
}
