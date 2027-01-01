import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError } from "@/lib/shop/guard";
import { peekStorefrontShop } from "@/lib/shop/shop";

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json()) as { email?: string };
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return Response.json({ error: "Enter a valid email" }, { status: 400 });
    }
    const db = supabaseAdmin();
    const { data: existing, error: lookupError } = await db
      .from("customers")
      .select("id, tags")
      .eq("shop_id", shop.id)
      .ilike("email", email)
      .maybeSingle();
    if (lookupError) return shopError(lookupError);
    if (existing?.id) {
      const tags = [...new Set([...(existing.tags ?? []), "newsletter"])];
      const { error } = await db
        .from("customers")
        .update({ accepts_marketing: true, accepts_marketing_updated_at: new Date().toISOString(), tags })
        .eq("id", existing.id);
      if (error) return shopError(error);
    } else {
      const { error } = await db.from("customers").insert({
        shop_id: shop.id,
        email,
        accepts_marketing: true,
        accepts_marketing_updated_at: new Date().toISOString(),
        tags: ["newsletter"],
        currency: shop.currency,
      });
      if (error) return shopError(error);
    }
    after(async () => {
      try {
        const { runShopAutomations } = await import("@/backend/mail/triggers");
        const { processEmailQueue } = await import("@/backend/mail/queue");
        await runShopAutomations({
          shopId: shop.id,
          trigger: "subscriber_joined",
          to: email,
          dedupeKey: `subscriber:${shop.id}:${email}`,
        });
        await processEmailQueue(5);
      } catch {
        /* Joining the list still succeeds when mail is not ready. */
      }
    });
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
