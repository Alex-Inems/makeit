import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth/account";

/** Dashboard pages: unsigned visitors go to login so a saved session can return here. */
export async function requireMerchantPage() {
  const account = await getAccount();
  if (!account) redirect("/dashboard/login");
  return account;
}
