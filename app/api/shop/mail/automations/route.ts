import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

const TRIGGERS = new Set(["subscriber_joined", "order_paid", "abandoned_checkout"]);

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as {
      id?: string;
      name?: string;
      subject?: string;
      body?: string;
      enabled?: boolean;
    };
    const id = String(body.id || "").trim();
    const name = String(body.name || "").trim();
    const subject = String(body.subject || "").trim();
    const message = String(body.body || "").trim();
    if (!id || name.length < 2) return Response.json({ error: "Name the automation." }, { status: 400 });
    if (subject.length < 2 || message.length < 2) {
      return Response.json({ error: "Add a subject and a message." }, { status: 400 });
    }
    const { data, error } = await supabaseAdmin()
      .from("automations")
      .update({
        name,
        enabled: body.enabled !== false,
        definition: { subject, body: message },
      })
      .eq("id", id)
      .eq("shop_id", shop.id)
      .select("id")
      .maybeSingle();
    if (error) return shopError(error);
    if (!data) return Response.json({ error: "Automation not found" }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as { name?: string; trigger?: string; subject?: string; body?: string };
    const trigger = String(body.trigger || "");
    const name = String(body.name || "").trim();
    const subject = String(body.subject || "").trim();
    const message = String(body.body || "").trim();
    if (!TRIGGERS.has(trigger)) return Response.json({ error: "Choose when this email should send." }, { status: 400 });
    if (name.length < 2 || subject.length < 2 || message.length < 2) {
      return Response.json({ error: "Add a name, subject, and message." }, { status: 400 });
    }
    const { data, error } = await supabaseAdmin()
      .from("automations")
      .insert({
        shop_id: shop.id,
        name,
        trigger,
        enabled: true,
        definition: { subject, body: message },
      })
      .select("id")
      .single();
    if (error || !data) return shopError(error || { message: "Could not save" });
    return Response.json({ ok: true, id: data.id });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
