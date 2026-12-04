import { getAccount } from "@/lib/auth/account";
import { unauthorized } from "@/lib/auth/admin";

export async function requireAdmin() {
  if (!(await getAccount())) return unauthorized();
  return null;
}

export function shopError(error: { message?: string } | null, fallback = "Request failed") {
  return Response.json({ error: error?.message || fallback }, { status: 400 });
}
