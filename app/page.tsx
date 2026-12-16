import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasSupabaseAuthCookie } from "@/lib/auth/supabase-session";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  const jar = await cookies();
  redirect(hasSupabaseAuthCookie(jar) ? "/admin" : "/admin/login");
  return null;
}
