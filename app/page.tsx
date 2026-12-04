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
  const cookie = (await cookies()).get(ACCOUNT_COOKIE)?.value;
  redirect(cookie ? "/stores" : "/admin/login");
  return null;
}
