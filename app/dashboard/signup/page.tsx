import { redirect } from "next/navigation";
import { WAITLIST_LAUNCH, WAITLIST_PATH } from "@/lib/platform/waitlist-launch";
import { SignupWizard } from "@/components/onboarding/signup-wizard";
import { Suspense } from "react";

export default function SignupPage() {
  if (WAITLIST_LAUNCH) redirect(WAITLIST_PATH);
  return (
    <Suspense fallback={<main className="onboard" />}>
      <SignupWizard />
    </Suspense>
  );
}
