import { Suspense } from "react";
import { StoresChrome } from "@/components/admin/stores-chrome";
import { requireMerchantPage } from "@/lib/auth/require-merchant-page";

export default function StoresLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="admin-app stores-app min-h-svh bg-background" />}>
      <MerchantStores>{children}</MerchantStores>
    </Suspense>
  );
}

async function MerchantStores({ children }: { children: React.ReactNode }) {
  await requireMerchantPage();
  return <StoresChrome>{children}</StoresChrome>;
}
