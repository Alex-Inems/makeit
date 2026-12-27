import { Suspense } from "react";
import { requireMerchantPage } from "@/lib/auth/require-merchant-page";

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<main className="onboard" />}>
      <MerchantSetup>{children}</MerchantSetup>
    </Suspense>
  );
}

async function MerchantSetup({ children }: { children: React.ReactNode }) {
  await requireMerchantPage();
  return children;
}
