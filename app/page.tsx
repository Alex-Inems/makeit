import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCOUNT_COOKIE } from "@/lib/auth/constants";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  const jar = await cookies();
  const makeit = jar.get(ACCOUNT_COOKIE)?.value;
  const supabaseSession = jar.getAll().some((cookie) => cookie.name.includes("-auth-token") && Boolean(cookie.value));
  redirect(makeit || supabaseSession ? "/admin" : "/admin/login");
  return null;
}
