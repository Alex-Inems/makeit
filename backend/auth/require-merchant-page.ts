import { redirect } from "next/navigation";
import { getAccount, getAuthUser } from "@/lib/auth/account";
import { WAITLIST_PATH } from "@/lib/platform/waitlist-launch";

/** Dashboard pages: unsigned visitors go to login; signed-in users without a merchant row go to waitlist. */
export async function requireMerchantPage() {
  const account = await getAccount();
  if (account) return account;
  if (await getAuthUser()) redirect(WAITLIST_PATH);
  redirect("/dashboard/login");
}
