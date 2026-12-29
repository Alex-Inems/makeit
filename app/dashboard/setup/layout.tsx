import { Suspense } from "react";
import { AuthEnterScreen } from "@/components/admin/auth-enter";
import { requireMerchantPage } from "@/lib/auth/require-merchant-page";

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AuthEnterScreen mode="hold" />}>
      <MerchantSetup>{children}</MerchantSetup>
    </Suspense>
  );
}

async function MerchantSetup({ children }: { children: React.ReactNode }) {
  await requireMerchantPage();
  return children;
}
