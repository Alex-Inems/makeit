import { adminSecret } from "@/lib/env";
import { processEmailQueue } from "@/backend/mail/queue";
import { queueAbandonedCheckouts } from "@/backend/mail/triggers";

function allowed(request: Request) {
  const header = request.headers.get("x-yangaa-cron") || "";
  const secret = process.env.MAIL_CRON_SECRET?.trim() || adminSecret();
  return header.length > 0 && header === secret;
}

export async function POST(request: Request) {
  if (!allowed(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await queueAbandonedCheckouts();
    const result = await processEmailQueue(25);
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send mail";
    return Response.json({ error: message }, { status: 500 });
  }
}
