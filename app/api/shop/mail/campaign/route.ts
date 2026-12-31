import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { queueCampaign } from "@/backend/mail/triggers";

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await request.json()) as { name?: string; subject?: string; body?: string; to?: string };
    const name = String(body.name || "").trim();
    const subject = String(body.subject || "").trim();
    const message = String(body.body || "").trim();
    const to = String(body.to || "").trim().toLowerCase();
    if (name.length < 2) return Response.json({ error: "Name the campaign." }, { status: 400 });
    if (subject.length < 2 || message.length < 2) {
      return Response.json({ error: "Add a subject and a message before sending." }, { status: 400 });
    }
    if (to && !to.includes("@")) return Response.json({ error: "Choose a subscriber." }, { status: 400 });
    const shop = await getShop();
    const result = await queueCampaign(shop.id, { name, subject, body: message, to: to || undefined });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
