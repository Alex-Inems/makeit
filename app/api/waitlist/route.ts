import { NextResponse } from "next/server";
import { parseWaitlistInput, saveWaitlistLead } from "@/lib/platform/waitlist";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    fullName?: string;
    email?: string;
    phone?: string;
    sellsAlready?: boolean | string;
  };
  const parsed = parseWaitlistInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    await saveWaitlistLead(parsed.value);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not join the waitlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
