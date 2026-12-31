import { unsubscribeTokenMatches } from "@/backend/mail/unsubscribe";
import { isMissingRelation } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { scope?: string; email?: string; token?: string };
  const scope = String(body.scope || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const token = String(body.token || "").trim();
  if (!scope || !email.includes("@") || !unsubscribeTokenMatches(scope, email, token)) {
    return Response.json({ error: "This unsubscribe link is not valid." }, { status: 400 });
  }

  const db = supabaseAdmin();
  if (scope === "platform") {
    const { error } = await db.from("waitlist").update({ unsubscribed_at: new Date().toISOString() }).eq("email", email);
    if (error && !isMissingRelation(error) && !/unsubscribed_at/i.test(error.message || "")) {
      return Response.json({ error: "Could not update your preference." }, { status: 500 });
    }
    return Response.json({ ok: true, kind: "platform" });
  }

  const { error } = await db
    .from("customers")
    .update({ accepts_marketing: false, accepts_marketing_updated_at: new Date().toISOString() })
    .eq("shop_id", scope)
    .eq("email", email);
  if (error) {
    if (isMissingRelation(error)) return Response.json({ ok: true, kind: "shop" });
    return Response.json({ error: "Could not update your preference." }, { status: 500 });
  }
  return Response.json({ ok: true, kind: "shop" });
}
