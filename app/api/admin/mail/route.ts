import { listPlatformMail, savePlatformMail } from "@/backend/mail/templates";
import { isPlatformAdmin } from "@/lib/platform/session";

export async function GET() {
  if (!(await isPlatformAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const mail = await listPlatformMail();
  return Response.json(mail);
}

export async function PUT(request: Request) {
  if (!(await isPlatformAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { id?: string; subject?: string; body?: string };
  const id = String(body.id || "").trim();
  const subject = String(body.subject || "").trim();
  const message = String(body.body || "").trim();
  if (subject.length < 2 || message.length < 2) {
    return Response.json({ error: "Add a subject and a message." }, { status: 400 });
  }
  try {
    await savePlatformMail(id, subject, message);
    return Response.json({ ok: true });
  } catch (error) {
    const text = error instanceof Error ? error.message : "Could not save";
    return Response.json({ error: text }, { status: text.includes("0023") ? 503 : 400 });
  }
}
