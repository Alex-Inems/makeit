import { getAccount, getAuthUser } from "@/lib/auth/account";

export async function GET() {
  try {
    const account = await getAccount();
    if (account) return Response.json({ account });
    if (await getAuthUser()) return Response.json({ account: null, waitlist: true }, { status: 403 });
    return Response.json({ account: null }, { status: 401 });
  } catch {
    return Response.json({ account: null }, { status: 401 });
  }
}
