import { NextResponse } from "next/server";
import { getAccount } from "@/lib/auth/account";
import { deleteAccountCompletely } from "@/lib/auth/delete-account";
import { ACCOUNT_COOKIE, ADMIN_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { clearedSessionCookies } from "@/lib/auth/session";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { requireAdmin, shopError } from "@/lib/shop/guard";

export async function DELETE(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const account = await getAccount();
  if (!account) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = (await request.json().catch(() => ({}))) as { confirm?: string };
    const confirm = String(body.confirm || "").trim().toLowerCase();
    if (confirm !== "delete" && confirm !== account.email.toLowerCase()) {
      return Response.json(
        { error: `Type DELETE or your email (${account.email}) to confirm.` },
        { status: 400 },
      );
    }

    await deleteAccountCompletely(account.id);

    const clear = clearedSessionCookies();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ACCOUNT_COOKIE, "", clear);
    res.cookies.set(ADMIN_COOKIE, "", clear);
    res.cookies.set(SHOP_COOKIE, "", clear);
    res.cookies.set(CUSTOMER_EMAIL_COOKIE, "", clear);
    return res;
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
