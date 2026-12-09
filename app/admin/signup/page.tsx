"use client";

import { Suspense } from "react";
import { SignupWizard } from "@/components/onboarding/signup-wizard";

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="onboard" />}>
      <SignupWizard />
    </Suspense>
  );
}
