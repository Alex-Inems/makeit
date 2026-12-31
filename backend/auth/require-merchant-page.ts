import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth/account";
/** Dashboard pages stay open for a registered merchant. Everyone else can sign in. */
export async function requireMerchantPage() {
  const account = await getAccount();
  if (account) return account;
  redirect("/dashboard/login");
}
