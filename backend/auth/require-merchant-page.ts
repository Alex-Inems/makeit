import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth/account";

/** Dashboard pages: unsigned visitors go to register, never an Unauthorized screen. */
export async function requireMerchantPage() {
  const account = await getAccount();
  if (!account) redirect("/dashboard/signup");
  return account;
}
