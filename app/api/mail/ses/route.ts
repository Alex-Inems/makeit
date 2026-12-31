import { markClickedBySes, markDelivered } from "@/backend/mail/events";
import { suppressEmail } from "@/backend/mail/queue";

function tokenOk(request: Request) {
  const expected = process.env.MAIL_WEBHOOK_SECRET?.trim();
  if (!expected) return false;
  return new URL(request.url).searchParams.get("token") === expected;
}

function addressesFrom(payload: Record<string, unknown>) {
  const found: string[] = [];
  const buckets = [payload.bounce, payload.complaint];
  for (const bucket of buckets) {
    if (!bucket || typeof bucket !== "object") continue;
    const recipients = (bucket as { bouncedRecipients?: Array<{ emailAddress?: string }>; complainedRecipients?: Array<{ emailAddress?: string }> })
      .bouncedRecipients || (bucket as { complainedRecipients?: Array<{ emailAddress?: string }> }).complainedRecipients || [];
    for (const person of recipients) {
      if (person.emailAddress) found.push(person.emailAddress);
    }
  }
  return found;
}

export async function POST(request: Request) {
  if (!tokenOk(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const type = String(body.Type || "");
  if (type === "SubscriptionConfirmation") {
    const subscribeUrl = String(body.SubscribeURL || "");
    try {
      const host = new URL(subscribeUrl).hostname;
      if (host.endsWith(".amazonaws.com")) await fetch(subscribeUrl);
    } catch {
      return Response.json({ error: "Could not confirm the SNS subscription" }, { status: 400 });
    }
    return Response.json({ ok: true });
  }
  let message = body;
  if (typeof body.Message === "string") {
    try {
      message = JSON.parse(body.Message) as Record<string, unknown>;
    } catch {
      return Response.json({ ok: true });
    }
  }
  const event = String(message.eventType || message.notificationType || "");
  const mail = message.mail as { messageId?: string } | undefined;
  const sesId = String(mail?.messageId || "");
  if (event === "Bounce" || event === "Complaint") {
    const reason = event === "Bounce" ? "bounce" : "complaint";
    for (const email of addressesFrom(message)) await suppressEmail(email, reason);
  } else if (event === "Delivery") {
    await markDelivered(sesId);
  } else if (event === "Click") {
    const click = message.click as { link?: string } | undefined;
    await markClickedBySes(sesId, String(click?.link || ""));
  } else if (event === "Open") {
    await markDelivered(sesId);
  }
  return Response.json({ ok: true });
}
