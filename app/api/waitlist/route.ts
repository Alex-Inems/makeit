import { NextResponse } from "next/server";
import { parseWaitlistInput, saveWaitlistLead, WaitlistTakenError, waitlistPublicCount } from "@/lib/platform/waitlist";

export async function GET() {
  try {
    return NextResponse.json({ count: await waitlistPublicCount() });
  } catch {
    const { WAITLIST_COUNT_BASE } = await import("@/lib/platform/waitlist-launch");
    return NextResponse.json({ count: WAITLIST_COUNT_BASE });
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    fullName?: string;
    email?: string;
    phone?: string;
    sellsAlready?: boolean | string;
  };
  const parsed = parseWaitlistInput(body);
  if (!parsed.ok) return NextResponse.json({ errors: parsed.errors }, { status: 400 });

  try {
    await saveWaitlistLead(parsed.value);
    try {
      const { enqueuePlatformEmail, processEmailQueue } = await import("@/backend/mail/queue");
      const { renderPlatformMail } = await import("@/backend/mail/templates");
      const mail = await renderPlatformMail("waitlist", { name: parsed.value.fullName });
      await enqueuePlatformEmail({
        kind: "waitlist",
        dedupeKey: `waitlist:${parsed.value.email}`,
        to: parsed.value.email,
        subject: mail.subject,
        paragraphs: mail.paragraphs,
      });
      await processEmailQueue(5);
    } catch {
      /* The signup is saved even when mail is not configured yet. */
    }
    return NextResponse.json({ ok: true, count: await waitlistPublicCount() });
  } catch (error) {
    if (error instanceof WaitlistTakenError) {
      return NextResponse.json({ errors: error.errors }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : "Could not join the waitlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
