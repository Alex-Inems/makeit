import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/landing/landing-page";
import { hasSupabaseAuthCookie } from "@/lib/auth/supabase-session";

export default function Page() {
  return (
    <Suspense fallback={<main className="land" />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  const jar = await cookies();
  if (hasSupabaseAuthCookie(jar)) redirect("/dashboard");
  return <LandingPage />;
}
