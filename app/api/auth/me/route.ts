import { getAccount } from "@/lib/auth/account";

export async function GET() {
  try {
    const account = await getAccount();
    if (!account) return Response.json({ account: null }, { status: 401 });
    return Response.json({ account });
  } catch {
    return Response.json({ account: null }, { status: 401 });
  }
}
