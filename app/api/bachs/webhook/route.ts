import { constructBachsEvent, bachsWebhookSecrets } from "@/lib/shop/bachs";
import { handleBachsEvent } from "@/lib/shop/bachs-webhook";

export async function POST(request: Request) {
  if (!bachsWebhookSecrets().length) return new Response("Webhook secret is not configured", { status: 503 });

  const raw = Buffer.from(await request.arrayBuffer());
  let event: { id?: string; type?: string; data?: Record<string, unknown>; account?: string; organization_id?: string };
  try {
    event = constructBachsEvent(raw, request.headers) as typeof event;
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    await handleBachsEvent(event);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[bachs] webhook", error instanceof Error ? error.message : "failed");
    return new Response("Webhook processing failed", { status: 500 });
  }
}
