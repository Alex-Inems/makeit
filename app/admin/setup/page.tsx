"use client";

import { Suspense } from "react";
import { SetupWizard } from "@/components/onboarding/setup-wizard";

export default function SetupPage() {
  return (
    <Suspense fallback={<main className="onboard" />}>
      <SetupWizard />
    </Suspense>
  );
}
