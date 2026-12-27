import { getAccount } from "@/lib/auth/account";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const account = await getAccount();
    if (!account) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const body = (await request.json()) as { current?: string; next?: string; confirm?: string };
    const current = String(body.current || "");
    const next = String(body.next || "");
    const confirm = String(body.confirm || "");
    if (next.length < 8 || next.length > 48) {
      return Response.json({ error: "8 to 48 characters, and different from your current password." }, { status: 400 });
    }
    if (next !== confirm) return Response.json({ error: "New passwords do not match" }, { status: 400 });
    if (next === current) return Response.json({ error: "8 to 48 characters, and different from your current password." }, { status: 400 });

    const db = supabaseAdmin();
    const { data } = await db.from("accounts").select("id, password_hash").eq("id", account.id).maybeSingle();
    const hash = String(data?.password_hash || "");
    if (!hash || !(await verifyPassword(current, hash))) {
      return Response.json({ error: "Current password is wrong" }, { status: 400 });
    }
    const { error } = await db.from("accounts").update({ password_hash: await hashPassword(next) }).eq("id", account.id);
    if (error) return shopError(error);
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
