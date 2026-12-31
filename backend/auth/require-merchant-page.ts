import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth/account";
import { WAITLIST_PATH } from "@/lib/platform/waitlist-launch";

/** Dashboard pages stay open for a registered merchant. Everyone else goes to the waitlist. */
export async function requireMerchantPage() {
  const account = await getAccount();
  if (account) return account;
  redirect(WAITLIST_PATH);
}
