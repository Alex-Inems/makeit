import { Suspense } from "react";
import { StoreWizard } from "@/components/onboarding/store-wizard";

export default function NewStorePage() {
  return (
    <Suspense
      fallback={
        <main className="onboard">
          <div className="onboard-card">
            <p className="onboard-hint">Loading…</p>
          </div>
        </main>
      }
    >
      <StoreWizard />
    </Suspense>
  );
}
